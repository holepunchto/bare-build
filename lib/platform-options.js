// The options that the dictionary of each platform takes, along with their
// flags. The overridable ones also exist at the top level, as their values can
// genuinely differ between platforms.
const overridable = [
  ['runtime', '--runtime <specifier>', 'The runtime to use'],
  ['icon', '--icon|-i <path>', 'The application icon'],
  ['identifier', '--identifier <id>', 'The unique application identifier'],
  ['sign', '--sign', 'Sign the application (default: only for ios-arm64)']
]

const apple = [
  ...overridable,
  ['assetCatalog', '--asset-catalog <path>', 'The asset catalog'],
  ['iconName', '--icon-name <name>', 'The icon name within the asset catalog'],
  ['infoPlist', '--info-plist <path>', 'The Info.plist template'],
  ['language', '--language <code>', 'The development language'],
  ['minimumVersion', '--minimum-version <version>', 'The minimum supported OS version'],
  ['applicationIdentity', '--application-identity <id>', 'The application signing identity'],
  ['installerIdentity', '--installer-identity <id>', 'The installer signing identity'],
  ['provisioningProfile', '--provisioning-profile <path>', 'The provisioning profile'],
  ['keychain', '--keychain <name>', 'The signing keychain'],
  ['entitlements', '--entitlements <path>', 'The signing entitlements']
]

const platforms = {
  darwin: [...apple, ['hardenedRuntime', '--hardened-runtime', 'Enable the hardened runtime']],
  ios: apple,
  android: [
    ...overridable,
    ['manifest', '--manifest <path>', 'The AndroidManifest.xml template'],
    ['permissions', '--permission <name>', 'A permission to request', true],
    ['resources', '--resources <path>', 'The resources directory'],
    ['minimumVersion', '--minimum-version <version>', 'The minimum supported SDK version'],
    ['targetVersion', '--target-version <version>', 'The target SDK version'],
    ['keystore', '--keystore <path>', 'The Java-based keystore file'],
    ['keystoreKey', '--keystore-key <name>', 'The name of the key within the keystore'],
    ['keystorePassword', '--keystore-password <password>', 'The password to the keystore']
  ],
  linux: [
    ...overridable,
    ['desktopEntry', '--desktop-entry <path>', 'The desktop entry template'],
    ['categories', '--category <name>', 'A desktop entry category', true],
    ['snap', '--snap', 'Apply compatibility patches for Snap'],
    ['key', '--key <hash>', 'The GPG signing key']
  ],
  win32: [
    ...overridable,
    ['appxManifest', '--appx-manifest <path>', 'The AppxManifest.xml template'],
    ['language', '--language <code>', 'The resource language code'],
    ['minimumVersion', '--minimum-version <version>', 'The minimum supported OS version'],
    ['targetVersion', '--target-version <version>', 'The target OS version'],
    ['subject', '--subject <id>', 'The signing subject'],
    ['subjectName', '--subject-name <name>', 'The signing subject friendly name'],
    ['thumbprint', '--thumbprint <sha1>', 'The signing subject thumbprint']
  ]
}

exports.overridable = overridable
exports.platforms = platforms

// The options that apply to `platform`: the top-level ones, with those that
// the platform takes applied over them.
exports.resolve = function resolve(opts, platform) {
  const result = { ...opts }
  const overrides = opts[platform] || {}

  for (const [option] of platforms[platform]) {
    if (overrides[option] !== undefined) result[option] = overrides[option]
  }

  return result
}

const hosts = {
  'android-arm': 'android',
  'android-arm64': 'android',
  'android-ia32': 'android',
  'android-x64': 'android',
  'darwin-arm64': 'darwin',
  'darwin-x64': 'darwin',
  'ios-arm64': 'ios',
  'ios-arm64-simulator': 'ios',
  'ios-x64-simulator': 'ios',
  'linux-arm64': 'linux',
  'linux-x64': 'linux',
  'win32-arm64': 'win32',
  'win32-x64': 'win32'
}

exports.toPlatform = function toPlatform(host) {
  if (host in hosts) return hosts[host]

  throw new Error(`Unknown host '${host}'`)
}
