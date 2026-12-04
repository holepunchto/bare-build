import Bundle from 'bare-bundle'

type Host =
  | 'android-arm'
  | 'android-arm64'
  | 'android-ia32'
  | 'android-x64'
  | 'darwin-arm64'
  | 'darwin-x64'
  | 'ios-arm64'
  | 'ios-arm64-simulator'
  | 'ios-x64-simulator'
  | 'linux-arm64'
  | 'linux-x64'
  | 'win32-arm64'
  | 'win32-x64'

/** A prebuilt runtime for one host. */
interface Prebuild {
  type: 'executable' | 'shared-library'
  path: string
  /**
   * Files to ship next to the prebuild, such as `.so`, `.dex`, `.dll` and `.pri` files. Only Android
   * and Windows apps and packages can ship them.
   */
  dependencies?: string[]
}

/** A native runtime, as exported by a module such as `bare-native/runtime`. */
interface Runtime {
  prebuilds: Partial<Record<Host, () => Prebuild>>
}

/**
 * The top-level options whose values can genuinely differ between platforms, which the options of
 * a platform can set over them.
 */
interface PlatformOptions {
  /** The runtime to build with for the platform. */
  runtime?: string | Runtime
  /** The application icon for the platform. */
  icon?: string
  /** The unique application identifier for the platform. */
  identifier?: string
  /** Whether to sign the application for the platform. */
  sign?: boolean
}

/** Options shared by `darwin` and `ios` hosts. */
interface AppleOptions extends PlatformOptions {
  /** The asset catalog. */
  assetCatalog?: string
  /** The icon name within the asset catalog. Defaults to `AppIcon`. */
  iconName?: string
  /** The `Info.plist` template, whose variables are escaped for XML. */
  infoPlist?: string
  /** The development language. Defaults to `en-US`. */
  language?: string
  /** The minimum supported OS version. Defaults to `13.0` for macOS and `15.0` for iOS. */
  minimumVersion?: string
  /** The application signing identity. Defaults to `Apple Development`. */
  applicationIdentity?: string
  /** The installer signing identity, which is required to sign a package. */
  installerIdentity?: string
  /** The provisioning profile. */
  provisioningProfile?: string
  /** The signing keychain. */
  keychain?: string
  /** The signing entitlements. */
  entitlements?: string
}

interface DarwinOptions extends AppleOptions {
  /** Enable the hardened runtime. Defaults to `false`. */
  hardenedRuntime?: boolean
}

type IOSOptions = AppleOptions

interface AndroidOptions extends PlatformOptions {
  /**
   * The `AndroidManifest.xml` template, which replaces the default one. Its variables are escaped for
   * XML.
   */
  manifest?: string
  /**
   * More permissions to request, such as `android.permission.CAMERA`, in addition to
   * `android.permission.INTERNET`.
   */
  permissions?: string[]
  /** The resources directory. */
  resources?: string
  /** The minimum supported SDK version. */
  minimumVersion?: string
  /** The target SDK version. */
  targetVersion?: string
  /** The Java-based keystore file, which is required to sign. */
  keystore?: string
  /** The name of the key within the keystore, which is required to sign a package. */
  keystoreKey?: string
  /** The password to the keystore, which is required to sign. */
  keystorePassword?: string
}

interface LinuxOptions extends PlatformOptions {
  /** The desktop entry template. */
  desktopEntry?: string
  /** The desktop entry categories. Defaults to `['Utility']`. */
  categories?: string[]
  /** Apply compatibility patches for Snap. Defaults to `false`. */
  snap?: boolean
  /** The GPG signing key. */
  key?: string
}

interface Win32Options extends PlatformOptions {
  /** The `AppxManifest.xml` template, whose variables are escaped for XML. */
  appxManifest?: string
  /** The resource language code. Defaults to `en-US`. */
  language?: string
  /** The minimum supported OS version. Defaults to `10.0.19045.0`. */
  minimumVersion?: string
  /** The target OS version. Defaults to `10.0.22621.0`. */
  targetVersion?: string
  /** The signing subject, which is the package publisher and is required to sign a package. */
  subject?: string
  /** The signing subject friendly name. */
  subjectName?: string
  /** The signing subject thumbprint. */
  thumbprint?: string
}

interface ExecutableOptions {
  /** The application name. Defaults to `productName` or `name` of `package.json`. */
  name?: string
  /**
   * The application version, which must be a semantic version for apps and packages. Defaults to
   * `version` of `package.json`.
   */
  version?: string
  /**
   * The name of the application author. Defaults to the name in `author` of `package.json`, which
   * may also give an email address and a URL.
   */
  author?: string
  /** Defaults to `description` of `package.json`. */
  description?: string
  /** The base path of the application, which its dependencies are resolved from. Defaults to `.`. */
  base?: string
  /** The hosts to build for. Defaults to the current host. */
  hosts?: Host[]
  /** The output directory. Defaults to `.`. */
  out?: string
  /** The runtime to build with, as a specifier or as the module it names. */
  runtime?: string | Runtime
  /** Module specifiers to defer resolution of. */
  defer?: string[]
  /**
   * Functions to pass each packed bundle through, in order, such as to lower or compress it. Each
   * returns the bundle to use in its place. A specifier names a module that exports one, resolved
   * from `base`.
   */
  transforms?: (string | Transform)[]
  /**
   * Read the source of the module at `url`, or `null` if there is none, such as to build an entry
   * point that is never written to disk. Defaults to reading the file.
   */
  readModule?: (url: URL) => Uint8Array | string | null | Promise<Uint8Array | string | null>
  /** List the files under the prefix `url`. Defaults to listing the directory. */
  listPrefix?: (url: URL) => Iterable<URL> | AsyncIterable<URL>
  /** Resolve the module at `url`. Defaults to its real path, following symbolic links. */
  resolveModule?: (url: URL) => URL | Promise<URL>
  /**
   * Extensions to type and store modules by in place of their own, such as `{ '.jsx': '.js' }`.
   * `readModule` must return source of the aliased type.
   */
  aliases?: Record<string, string>
  /**
   * Sign the application. Defaults to `true` for `ios-arm64`, as an iPhone or iPad only runs signed
   * code, and to `false` otherwise.
   */
  sign?: boolean

  darwin?: DarwinOptions
  ios?: IOSOptions
  android?: AndroidOptions
  linux?: LinuxOptions
  win32?: Win32Options
}

interface BuildOptions extends ExecutableOptions {
  /**
   * What to build: an `app`, a `package` for distribution, or a standalone `executable`. Defaults
   * to `app`.
   */
  format?: 'app' | 'package' | 'executable'
  /**
   * The unique application identifier, which is required for every platform built for unless
   * building an `executable`.
   */
  identifier?: string
  /** The application icon. */
  icon?: string
  /** The preflight entry point of the application. */
  preflight?: string
  /** Modules whose addons to link into the application without bundling them. */
  link?: string[]
}

interface TransformContext {
  /** The hosts the bundle is built for. */
  hosts: Host[]
}

type Transform = (bundle: Bundle, context: TransformContext) => Bundle | Promise<Bundle>

/** Something a build has written. */
interface Resource {
  /**
   * `file` for a file written along the way that remains when the build ends, and `app`, `package`
   * or `executable` for what the build makes.
   */
  type: 'file' | 'app' | 'package' | 'executable'
  path: string
}

/**
 * Build the application at `entry`, yielding every resource as it is written. An app that exists
 * from an earlier build is replaced rather than written into.
 */
declare function build(entry: string, opts?: BuildOptions): AsyncGenerator<Resource, void, void>

declare namespace build {
  export {
    type AndroidOptions,
    type BuildOptions,
    type DarwinOptions,
    type Host,
    type IOSOptions,
    type LinuxOptions,
    type PlatformOptions,
    type Prebuild,
    type Resource,
    type Runtime,
    type ExecutableOptions,
    type Transform,
    type TransformContext,
    type Win32Options
  }
}

export = build
