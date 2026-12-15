const path = require('path')
const unpack = require('bare-unpack')
const { MachO } = require('bare-lief')
const tpl = require('bare-tpl')
const { Version } = require('bare-semver')
const link = require('../../link')
const modules = require('../../modules')
const fs = require('../../fs')
const resolvePrebuild = require('../../prebuild')
const resolveMinimumVersion = require('../../minimum-version')
const escapeXML = require('../../escape-xml')
const { apple } = require('../../assets')
const sign = require('./sign')
const ordered = require('../../ordered')

// https://developer.apple.com/documentation/bundleresources/placing-content-in-a-bundle
module.exports = async function* createApp(entries, bundle, preflight, hosts, out, opts = {}) {
  const isMac = hosts.some((host) => host.startsWith('darwin'))

  const {
    name,
    defer,
    identifier,
    version,
    description,
    author,
    language = 'en-US',
    icon = apple.icon,
    assetCatalog,
    iconName = 'AppIcon',
    sign: signed,
    applicationIdentity = 'Apple Development',
    keychain,
    provisioningProfile,
    infoPlist,
    runtime
  } = opts

  const minimumVersion = isMac
    ? resolveMinimumVersion(opts, 'darwin', '13.0')
    : resolveMinimumVersion(opts, 'ios', '15.0')

  const app = path.resolve(out, `${name}.app`)
  await fs.rm(app)
  await fs.makeDir(app)

  const main = isMac ? path.join(app, 'Contents') : app
  await fs.makeDir(main)

  const resources = isMac ? path.join(main, 'Resources') : main
  await fs.makeDir(resources)

  const assets = path.join(resources, 'app')

  const frameworks = path.join(main, 'Frameworks')

  if (isMac) await fs.makeDir(path.join(main, 'MacOS'))

  yield* ordered([
    link(entries, {
      hosts,
      out: frameworks,
      defer,
      ...modules(opts),
      sign: signed,
      [isMac ? 'darwin' : 'ios']: { identity: applicationIdentity, keychain, minimumVersion }
    }),
    createExecutable(),
    createDependencies(),
    createContents()
  ])

  async function* createExecutable() {
    const inputs = []

    for (const host of hosts) {
      const { path: input } = resolvePrebuild(host, 'executable', runtime)

      inputs.push(input)
    }

    const executable = isMac ? path.join(main, 'MacOS', name) : path.join(main, name)

    if (inputs.length === 1) {
      await fs.copyFile(inputs[0], executable)
    } else {
      const binaries = []

      for (const input of inputs) binaries.push(MachO.FatBinary.parse(await fs.readFile(input)))

      MachO.FatBinary.merge(binaries).toDisk(executable)
    }

    // Signing the app signs the executable, while signing it on its own also
    // checks the frameworks that are still being linked.
    await fs.chmod(executable, 0o755)
    yield executable
  }

  // The libraries that the runtime links, merged across the hosts as its
  // executable is.
  async function* createDependencies() {
    const dependencies = new Map()

    for (const host of hosts) {
      const { dependencies: inputs = [] } = resolvePrebuild(host, 'executable', runtime)

      for (const input of inputs) {
        const name = path.basename(input)

        if (!dependencies.has(name)) dependencies.set(name, [])

        dependencies.get(name).push(input)
      }
    }

    for (const [name, inputs] of dependencies) {
      let dependency
      let binary

      switch (path.extname(name)) {
        case '.framework':
          dependency = path.join(frameworks, name)
          binary = path.basename(name, '.framework')
          break
        case '.dylib':
          dependency = path.join(frameworks, name)
          binary = null
          break
        default:
          continue
      }

      await fs.makeDir(frameworks)
      await fs.cp(inputs[0], dependency)

      if (inputs.length > 1) {
        const binaries = []

        for (const input of inputs) {
          const file = binary === null ? input : path.join(input, binary)

          binaries.push(MachO.FatBinary.parse(await fs.readFile(file)))
        }

        MachO.FatBinary.merge(binaries).toDisk(
          binary === null ? dependency : await fs.realPath(path.join(dependency, binary))
        )
      }

      await sign(dependency, opts)
      yield dependency
    }
  }

  async function* createContents() {
    bundle = await bundle
    preflight = await preflight

    if (provisioningProfile) {
      await fs.copyFile(
        path.resolve(provisioningProfile),
        path.join(main, 'embedded.mobileprovision')
      )
    }

    const infoPlistPath = path.join(main, 'Info.plist')

    const { major, minor, patch } = Version.parse(version)

    const variables = escapeXML({
      name,
      identifier,
      version: `${major}.${minor}.${patch}`,
      description,
      author,
      language: language.replaceAll('-', '_'),
      minimumVersion,
      iconKey: assetCatalog ? 'CFBundleIconName' : 'CFBundleIconFile',
      iconValue: assetCatalog ? iconName : 'app'
    })

    const createPropertyList = isMac ? createMacOSPropertyList : createIOSPropertyList

    if (infoPlist) {
      await fs.writeFile(
        infoPlistPath,
        tpl.render(await fs.readFile(path.resolve(infoPlist)), variables)
      )
    } else {
      await fs.writeFile(infoPlistPath, createPropertyList(variables))
    }

    yield infoPlistPath

    const pkgInfo = path.join(main, 'PkgInfo')
    await fs.writeFile(pkgInfo, 'APPL????')
    yield pkgInfo

    const unpacked = []

    bundle = await unpack(bundle, { files: false, assets: true }, async (key) => {
      const target = path.join(assets, key)

      await fs.makeDir(path.dirname(target))
      await fs.writeFile(target, bundle.read(key))

      await sign(target, opts)

      unpacked.push(target)

      return '/../app' + key
    })

    yield* unpacked

    const appBundle = path.join(resources, 'app.bundle')
    await fs.writeFile(appBundle, bundle.toBuffer())
    await sign(appBundle, opts)
    yield appBundle

    if (preflight) {
      const preflightBundle = path.join(resources, 'preflight.bundle')
      await fs.writeFile(preflightBundle, preflight.toBuffer())
      await sign(preflightBundle, opts)
      yield preflightBundle
    }

    if (assetCatalog) {
      const catalog = path.join(resources, 'Assets.car')
      await fs.copyFile(path.resolve(assetCatalog), catalog)
      await sign(catalog, opts)
      yield catalog
    } else {
      const appIcon = path.join(resources, 'app' + path.extname(icon))
      await fs.cp(path.resolve(icon), appIcon)
      await sign(appIcon, opts)
      yield appIcon
    }
  }

  await sign(app, opts)
  return app
}

function createMacOSPropertyList(opts) {
  const { name, identifier, version, author, language, minimumVersion, iconKey, iconValue } = opts

  return `\
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple Computer//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>CFBundleDisplayName</key>
  <string>${name}</string>
  <key>CFBundleIdentifier</key>
  <string>${identifier}</string>
  <key>CFBundleVersion</key>
  <string>${version}</string>
  <key>CFBundleShortVersionString</key>
  <string>${version}</string>
  <key>CFBundleExecutable</key>
  <string>${name}</string>
  <key>${iconKey}</key>
  <string>${iconValue}</string>
  <key>CFBundlePackageType</key>
  <string>APPL</string>
  <key>CFBundleDevelopmentRegion</key>
  <string>${language}</string>
  <key>LSMinimumSystemVersion</key>
  <string>${minimumVersion}</string>
  <key>NSHumanReadableCopyright</key>
  <string>${author}</string>
</dict>
</plist>
`
}

function createIOSPropertyList(opts) {
  const { name, identifier, version, author, language, minimumVersion, iconKey, iconValue } = opts

  return `\
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple Computer//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>CFBundleDisplayName</key>
  <string>${name}</string>
  <key>CFBundleIdentifier</key>
  <string>${identifier}</string>
  <key>CFBundleVersion</key>
  <string>${version}</string>
  <key>CFBundleShortVersionString</key>
  <string>${version}</string>
  <key>CFBundleExecutable</key>
  <string>${name}</string>
  <key>${iconKey}</key>
  <string>${iconValue}</string>
  <key>CFBundlePackageType</key>
  <string>APPL</string>
  <key>CFBundleDevelopmentRegion</key>
  <string>${language}</string>
  <key>MinimumOSVersion</key>
  <string>${minimumVersion}</string>
  <key>NSHumanReadableCopyright</key>
  <string>${author}</string>
  <key>UILaunchScreen</key>
  <dict>
    <key>UIImageName</key>
    <string></string>
  </dict>
</dict>
</plist>
`
}
