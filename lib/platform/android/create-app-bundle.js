const path = require('path')
const unpack = require('bare-unpack')
const tpl = require('bare-tpl')
const { Version } = require('bare-semver')
const link = require('../../link')
const modules = require('../../modules')
const APK = require('#apk')
const fs = require('../../fs')
const escapeXML = require('../../escape-xml')
const run = require('../../run')
const resolvePrebuild = require('../../prebuild')
const resolveMinimumVersion = require('../../minimum-version')
const declared = require('../../declared')
const toArch = require('./to-arch')
const { android } = require('../../assets')

module.exports = async function createAppBundle(
  entries,
  bundle,
  preflight,
  hosts,
  out,
  opts = {},
  format = 'aab'
) {
  const {
    name,
    defer,
    identifier,
    version,
    description,
    author,
    resources,
    targetVersion = APK.constants.DEFAULT_TARGET_SDK,
    manifest,
    permissions = [],
    sign = false,
    keystore,
    keystoreKey,
    keystorePassword,
    runtime
  } = opts

  const minimumVersion = resolveMinimumVersion(opts, 'android', APK.constants.DEFAULT_MINIMUM_SDK)

  const {
    activity = 'to.holepunch.bare.Activity',
    configChanges = CONFIG_CHANGES,
    permissions: runtimePermissions = []
  } = declared(runtime, 'android')

  const archs = new Map()

  for (const host of hosts) archs.set(toArch(host), host)

  const temp = await fs.tempDir()

  try {
    const lib = path.join(temp, 'lib')
    await fs.makeDir(lib)

    const assets = path.join(temp, 'assets')
    await fs.makeDir(assets)

    const classes = path.join(temp, 'dex')
    await fs.makeDir(classes)

    const staging = path.join(temp, 'staging')
    await fs.makeDir(staging)

    const runtimeClasses = []
    const addonClasses = []

    for await (const resource of link(entries, { hosts, out: lib, defer, ...modules(opts) })) {
      switch (path.extname(resource)) {
        case '.dex': {
          const dex = path.join(staging, `addon-${addonClasses.length}.dex`)
          await fs.renameFile(resource, dex)
          addonClasses.push(dex)
          break
        }
        case '.jar': {
          await fs.rm(resource)
          break
        }
      }
    }

    const seen = new Set()

    for (const [arch, host] of archs) {
      const { path: prebuild, dependencies = [] } = resolvePrebuild(host, 'shared-library', runtime)

      await fs.makeDir(path.join(lib, arch))

      for (const dependency of dependencies) {
        const name = path.basename(dependency)

        switch (path.extname(name)) {
          case '.so': {
            const so = path.join(lib, arch, name)
            await fs.copyFile(dependency, so)
            break
          }
          case '.dex': {
            // DEX files aren't architecture specific, yet they're duplicated
            // across the per-architecture prebuild directories. We therefore
            // need to deduplicate them.
            if (seen.has(name)) continue
            seen.add(name)
            const dex = path.join(staging, `runtime-${runtimeClasses.length}.dex`)
            await fs.copyFile(dependency, dex)
            runtimeClasses.push(dex)
            break
          }
        }
      }

      const so = path.join(lib, arch, path.basename(prebuild))
      await fs.copyFile(prebuild, so)
    }

    const written = []
    const dexes = []

    // An archive numbers its DEX files `classes.dex`, `classes2.dex` and so on
    // with no gaps, and loads the first before anything else has run, which is
    // why the runtime's come first.
    for (const source of [...runtimeClasses, ...addonClasses]) {
      const contents = await fs.readFile(source)

      // A package reachable by more than one path is walked more than once, and
      // the same classes twice over is not the archive that was meant.
      if (written.some((seen) => seen.equals(contents))) continue

      written.push(contents)

      const dex = path.join(
        classes,
        written.length === 1 ? 'classes.dex' : `classes${written.length}.dex`
      )

      await fs.writeFile(dex, contents)
      dexes.push(dex)
    }

    bundle = await bundle
    preflight = await preflight

    const keys = []

    // An APK cannot be read from as a directory, so the runtime extracts the
    // assets next to the bundle and needs to be told which there are.
    bundle = await unpack(bundle, { files: false, assets: true }, async (key) => {
      const target = path.join(assets, 'app', key)

      await fs.makeDir(path.dirname(target))
      await fs.writeFile(target, bundle.read(key))

      keys.push(key)

      return '/../app' + key
    })

    const appAssets = path.join(assets, 'app.assets')
    await fs.writeFile(appAssets, keys.map((key) => key + '\n').join(''))

    const appBundle = path.join(assets, 'app.bundle')
    await fs.writeFile(appBundle, bundle.toBuffer())

    if (preflight) {
      const preflightBundle = path.join(assets, 'preflight.bundle')
      await fs.writeFile(preflightBundle, preflight.toBuffer())
    }

    const androidManifestPath = path.join(temp, 'AndroidManifest.xml')

    const { major, minor, patch } = Version.parse(version)

    const variables = escapeXML({
      name,
      identifier,
      activity,
      version: `${major}.${minor}.${patch}`,
      versionCode: major * 1000000 + minor * 1000 + patch,
      description,
      author,
      icon: resources ? '@mipmap/ic_launcher' : null,
      minimumVersion,
      targetVersion,
      configChanges: configChanges.join('|'),
      // Bare applications almost always use the network, so every app may.
      permissions: [
        ...new Set(['android.permission.INTERNET', ...runtimePermissions, ...permissions])
      ]
    })

    const template = manifest ? path.resolve(manifest) : android.manifest

    await fs.writeFile(androidManifestPath, tpl.render(await fs.readFile(template), variables))

    // An APK keeps its DEX files at its root.
    if (format === 'apk') {
      const apk = path.join(out, name + '.apk')
      await APK.createAPK(androidManifestPath, apk, {
        include: [lib, assets, ...dexes],
        resources,
        targetSDK: targetVersion,
        sign,
        keystore,
        keystoreKey,
        keystorePassword
      })
      return apk
    }

    const aab = path.join(out, name + '.aab')
    await APK.createAppBundle(androidManifestPath, aab, {
      include: [lib, assets, classes],
      resources,
      targetSDK: targetVersion
    })

    if (sign) {
      await run('jarsigner', [
        '-keystore',
        path.resolve(keystore),
        '-storepass',
        keystorePassword,
        aab,
        keystoreKey
      ])
    }
    return aab
  } finally {
    await fs.rm(temp)
  }
}

// A Bare application draws its own interface, so it handles every configuration
// change itself rather than letting one destroy and recreate the activity.
const CONFIG_CHANGES = [
  'density',
  'fontScale',
  'keyboard',
  'keyboardHidden',
  'layoutDirection',
  'locale',
  'mcc',
  'mnc',
  'navigation',
  'orientation',
  'screenLayout',
  'screenSize',
  'smallestScreenSize',
  'touchscreen',
  'uiMode'
]
