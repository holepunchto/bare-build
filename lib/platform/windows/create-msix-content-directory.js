const path = require('path')
const unpack = require('bare-unpack')
const { PE } = require('bare-lief')
const tpl = require('bare-tpl')
const { Version } = require('bare-semver')
const link = require('../../link')
const modules = require('../../modules')
const fs = require('../../fs')
const escapeXML = require('../../escape-xml')
const { windows } = require('../../assets')
const resolvePrebuild = require('../../prebuild')
const resolveMinimumVersion = require('../../minimum-version')
const sign = require('./sign')

module.exports = async function* createMSIXContentDirectory(
  entries,
  bundle,
  preflight,
  host,
  out,
  opts = {}
) {
  const {
    name,
    defer,
    identifier,
    version,
    icon = windows.icon,
    description,
    author,
    language = 'en-US',
    subject = unsignedSubject,
    targetVersion = '10.0.22621.0',
    appxManifest,
    sign: signed,
    subjectName,
    thumbprint,
    runtime
  } = opts

  const minimumVersion = resolveMinimumVersion(opts, 'win32', '10.0.19045.0')

  let arch

  switch (host) {
    case 'win32-arm64':
      arch = 'arm64'
      break
    case 'win32-x64':
      arch = 'x64'
      break
  }

  const app = path.resolve(out, name)

  // Nothing in its name marks the directory as an app, so only one that an
  // earlier build made is replaced.
  if (await fs.isFile(path.join(app, 'AppxManifest.xml'))) await fs.rm(app)

  const bin = path.join(app, 'App')
  await fs.makeDir(bin)

  const icons = path.join(app, 'Assets')
  await fs.makeDir(icons)

  const assets = path.join(bin, 'app')

  yield* link(entries, {
    hosts: [host],
    out: bin,
    defer,
    ...modules(opts),
    sign: signed,
    win32: { subjectName, thumbprint }
  })

  const { path: prebuild, dependencies = [] } = resolvePrebuild(host, 'executable', runtime)

  for (const dependency of dependencies) {
    const name = path.basename(dependency)

    switch (path.extname(name)) {
      case '.dll': {
        const dll = path.join(bin, name)
        await fs.copyFile(dependency, dll)
        await sign(dll, opts)
        yield dll
        break
      }
      case '.pri': {
        const pri = path.join(bin, name)
        await fs.copyFile(dependency, pri)
        yield pri
        break
      }
    }
  }

  const binary = PE.Binary.parse(await fs.readFile(prebuild))

  binary.optionalHeader.subsystem = PE.OptionalHeader.SUBSYSTEM.WINDOWS_GUI

  const executable = path.join(bin, name + '.exe')
  binary.toDisk(executable)
  await sign(executable, opts)
  yield executable

  bundle = await bundle
  preflight = await preflight

  const unpacked = []

  bundle = await unpack(bundle, { files: false, assets: true }, async (key) => {
    const target = path.join(assets, key)

    await fs.makeDir(path.dirname(target))
    await fs.writeFile(target, bundle.read(key))

    unpacked.push(target)

    return '/../app' + key
  })

  yield* unpacked

  const appBundle = path.join(bin, 'app.bundle')
  await fs.writeFile(appBundle, bundle.toBuffer())
  yield appBundle

  if (preflight) {
    const preflightBundle = path.join(bin, 'preflight.bundle')
    await fs.writeFile(preflightBundle, preflight.toBuffer())
    yield preflightBundle
  }

  const appxManifestPath = path.join(app, 'AppxManifest.xml')

  const { major, minor, patch } = Version.parse(version)

  const variables = escapeXML({
    name,
    identifier,
    version: `${major}.${minor}.${patch}.0`,
    description,
    author,
    language,
    logo: `Assets\\Logo${path.extname(icon)}`,
    executable: `App\\${name}.exe`,
    arch,
    subject,
    minimumVersion,
    targetVersion
  })

  if (appxManifest) {
    await fs.writeFile(
      appxManifestPath,
      tpl.render(await fs.readFile(path.resolve(appxManifest)), variables)
    )
  } else {
    await fs.writeFile(appxManifestPath, createAppxManifest(variables))
  }

  yield appxManifestPath

  const appIcon = path.join(icons, 'Logo' + path.extname(icon))
  await fs.cp(path.resolve(icon), appIcon)
  yield appIcon

  return app
}

// https://learn.microsoft.com/en-us/windows/msix/package/unsigned-package
const unsignedSubject = 'CN=AppModelSamples, OID.2.25.311729368913984317654407730594956997722=1'

function createAppxManifest(opts) {
  const {
    name,
    identifier,
    version,
    description,
    author,
    language,
    logo,
    executable,
    arch,
    subject,
    minimumVersion,
    targetVersion
  } = opts

  return `\
<?xml version="1.0" encoding="utf-8"?>
<Package
  xmlns="http://schemas.microsoft.com/appx/manifest/foundation/windows10"
  xmlns:uap="http://schemas.microsoft.com/appx/manifest/uap/windows10"
  xmlns:rescap="http://schemas.microsoft.com/appx/manifest/foundation/windows10/restrictedcapabilities"
  IgnorableNamespaces="rescap"
>
  <Identity Name="${identifier}" Version="${version}" Publisher="${subject}" ProcessorArchitecture="${arch}" />
  <Properties>
    <DisplayName>${name}</DisplayName>
    <PublisherDisplayName>${author}</PublisherDisplayName>
    <Description>${description}</Description>
    <Logo>${logo}</Logo>
  </Properties>
  <Resources>
    <Resource Language="${language}" />
  </Resources>
  <Dependencies>
    <TargetDeviceFamily Name="Windows.Desktop" MinVersion="${minimumVersion}" MaxVersionTested="${targetVersion}" />
  </Dependencies>
  <Capabilities>
    <rescap:Capability Name="runFullTrust" />
  </Capabilities>
  <Applications>
    <Application Id="App" Executable="${executable}" EntryPoint="Windows.FullTrustApplication">
      <uap:VisualElements DisplayName="${name}" Description="${description}" Square150x150Logo="${logo}" Square44x44Logo="${logo}" BackgroundColor="transparent" />
    </Application>
  </Applications>
</Package>
`
}
