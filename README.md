# bare-build

Application builder for Bare that allows developers to package their JavaScript code as either native application bundles or standalone executables for both desktop and mobile.

```
npm i [-g] bare-build
```

## Usage

```js
const build = require('bare-build')

for await (const resource of build('/path/to/app.js', {
  base: '/path/to/',
  hosts: ['darwin-arm64', 'darwin-x64'],
  icon: 'icon.png',
  identifier: 'com.example.App'
})) {
  console.log(resource)
}
```

```console
bare-build \
  --host darwin-arm64 --host darwin-x64 \
  --icon icon.png \
  --identifier com.example.App \
  app.js
```

## Formats

| Platform | `app`                      | `package`   | `executable`                                                  |
| :------- | :------------------------- | :---------- | :------------------------------------------------------------ |
| Linux    | `.AppDir`, Snap compatible | `.AppImage` | ELF executable with self-extracting `.so` libraries           |
| Android  | `.apk`                     | `.aab`      | ELF executable with self-extracting `.so` libraries           |
| macOS    | `.app`                     | `.pkg`      | Mach-O executable with self-extracting `.framework` libraries |
| iOS      | `.app`                     | `.pkg`      | Mach-O executable with self-extracting `.framework` libraries |
| Windows  | Plain directory            | `.msix`     | PE executable with self-extracting `.dll` libraries           |

The format is chosen with the `format` option, which defaults to `app`. On the command line, pass `--format package` or `--format executable` for the other two.

Each build is written to a directory of its own within the output directory. Apps and packages for macOS, iOS and the iOS simulator go in `darwin`, `ios` and `ios-simulator`, as all of their architectures go in one executable. Those for Android go in `android`, as all of their architectures go in one archive. Everything else goes in a directory named after its host, such as `linux-x64` or `win32-arm64`.

## Runtimes

`bare-build` ships with portable runtimes for all supported systems. Similarly to the `bare` CLI, the portable runtimes are designed to run only the I/O event loop of Bare and they're therefore mostly suited for standalone CLI applications. That's why we refer to them as portable; the same code will run the same way across all systems. For developing native GUI applications, however, the portable runtimes fall short as such applications require tight integration with the native event loop of the corresponding system, such as [`CFRunLoop`][cfrunloop] in Core Foundation or [`Looper`][looper] in Android. These applications must instead use a native runtime designed specifically for the system on which they're run.

[cfrunloop]: https://developer.apple.com/documentation/corefoundation/cfrunloop
[looper]: https://developer.android.com/reference/android/os/Looper

For that purpose, an alternative runtime can be specified via the `runtime` option or the `--runtime` flag. As with the portable runtimes, we maintain native runtimes for all supported systems.

| Platform | Runtime                                                     | API                               | CLI                              |
| :------- | :---------------------------------------------------------- | :-------------------------------- | :------------------------------- |
| Linux    | [bare-gtk](https://github.com/holepunchto/bare-gtk)         | `runtime: 'bare-gtk/runtime'`     | `--runtime bare-gtk/runtime`     |
| Android  | [bare-ndk](https://github.com/holepunchto/bare-ndk)         | `runtime: 'bare-ndk/runtime'`     | `--runtime bare-ndk/runtime`     |
| macOS    | [bare-app-kit](https://github.com/holepunchto/bare-app-kit) | `runtime: 'bare-app-kit/runtime'` | `--runtime bare-app-kit/runtime` |
| iOS      | [bare-ui-kit](https://github.com/holepunchto/bare-ui-kit)   | `runtime: 'bare-ui-kit/runtime'`  | `--runtime bare-ui-kit/runtime`  |
| Windows  | [bare-win-ui](https://github.com/holepunchto/bare-win-ui)   | `runtime: 'bare-win-ui/runtime'`  | `--runtime bare-win-ui/runtime`  |

### Embedded bundles

In standalone executables, `bare-build` embeds the application bundle directly into the prebuilt executable. Custom runtimes must therefore expose a platform-specific anchor for the bundle that `bare-build` can locate and populate. The portable runtimes shipped with `bare-build` are good references for each platform.

| Platform        | Format | Anchor                                                     | Notes                                                                                                              |
| :-------------- | :----- | :--------------------------------------------------------- | :----------------------------------------------------------------------------------------------------------------- |
| Linux / Android | ELF    | Weak symbols `__bare_bundle_begin` and `__bare_bundle_end` | Declare as `extern char ...[] __attribute__((weak));`. `bare-build` adds a read-only segment and points them at it |
| macOS / iOS     | Mach-O | Segment `__BARE`, section `__bundle`                       | `bare-build` adds the segment to the executable; read with `getsectiondata(&_mh_execute_header, "__BARE", ...)`    |
| Windows         | PE     | Section `.bare`                                            | `bare-build` adds the section to the executable; locate it by iterating the section table at runtime               |

### Application identifier

In apps and packages on Linux, `bare-build` will optionally populate the `__bare_identifier` symbol with the application identifier if exposed by the runtime. That is the value of `--linux-identifier`, or of `--identifier` if it isn't given. This lets GTK runtimes pass the identifier to `gtk_application_new()` without recompiling. Declare it the same way as the bundle symbols:

```c
extern char __bare_identifier[] __attribute__((weak));
```

If the symbol is absent, `bare-build` leaves the executable untouched.

### Windows subsystem

On Windows, `bare-build` overwrites the PE `OptionalHeader.Subsystem` field of the prebuilt executable based on the format: `IMAGE_SUBSYSTEM_WINDOWS_CUI` for standalone executables and `IMAGE_SUBSYSTEM_WINDOWS_GUI` for apps and packages. Custom runtimes therefore can't lock in their own subsystem; link with either and `bare-build` will reset it to match the format.

### Prebuilds

A runtime exports a `prebuilds` object with a function for each host it supports. Each returns the prebuild for that host:

```js
exports.prebuilds = {
  'darwin-arm64': () => ({
    type: 'executable',
    path: require.asset('./prebuilds/darwin-arm64/bare', __filename),
    dependencies: []
  })
}
```

`type` is `executable` or `shared-library`. Android apps and packages need a `shared-library`, and everything else needs an `executable`. `dependencies` lists files to ship next to the prebuild, such as `.so` and `.dex` files on Android and `.dll` and `.pri` files on Windows. Only Android and Windows apps and packages can ship them, so a build fails if a prebuild for any other host or format lists any.

### Platform requirements

A runtime can also export a `platforms` object, which declares what its prebuilds require of the apps and packages of each platform:

```js
exports.platforms = {
  darwin: { minimumVersion: '14.4' },
  ios: { minimumVersion: '18.0' },
  android: {
    activity: 'com.example.runtime.Activity',
    configChanges: ['orientation', 'screenSize'],
    permissions: ['android.permission.CAMERA']
  }
}
```

| Platform                            | Key              | Effect                                                                                                                                                                           |
| :---------------------------------- | :--------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `darwin`, `ios`, `android`, `win32` | `minimumVersion` | The lowest OS version, or SDK version on Android, that the prebuilds run on. It raises the default `minimumVersion` of the platform, and a build fails if one below it is given. |
| `android`                           | `activity`       | The class of the activity that runs the application. Defaults to `to.holepunch.bare.Activity`.                                                                                   |
| `android`                           | `configChanges`  | The configuration changes the activity handles itself. Defaults to every change, as a Bare application draws its own interface.                                                  |
| `android`                           | `permissions`    | The permissions the runtime needs, which are requested along with `android.permission.INTERNET` and those in `android.permissions`.                                              |

## API

#### `for await (const resource of build(entry[, options]))`

Build the application, yielding every resource as it is written. An app that exists from an earlier build is replaced rather than written into.

Each resource is an object with a `type` and a `path`. A file written along the way that remains when the build ends has the type `file`, and what the build makes has the type of the format: `app`, `package` or `executable`. One of those is yielded for each platform, operating system or architecture that is built separately:

```js
for await (const resource of build('/path/to/app.js', {
  identifier: 'com.example.App',
  hosts: ['ios-arm64']
})) {
  if (resource.type === 'app') console.log('Built', resource.path)
}
```

Options include:

```js
options = {
  format: 'app',
  name: pkg.productName || pkg.name,
  version: pkg.version,
  author: pkg.author,
  description: pkg.description,
  identifier,
  icon,
  base: '.',
  hosts: [host],
  out: '.',
  preflight,
  runtime,
  defer: [],
  link: [],
  transforms: [],
  readModule,
  listPrefix,
  resolveModule,
  aliases,
  sign: false,
  darwin: {
    assetCatalog,
    iconName: 'AppIcon',
    infoPlist,
    language: 'en-US',
    minimumVersion: '13.0',
    applicationIdentity: 'Apple Development',
    installerIdentity,
    provisioningProfile,
    keychain,
    entitlements,
    hardenedRuntime: false
  },
  ios: {
    // The same as `darwin`, without `hardenedRuntime`
    minimumVersion: '15.0'
  },
  android: {
    manifest,
    permissions: [],
    resources,
    minimumVersion,
    targetVersion,
    keystore,
    keystoreKey,
    keystorePassword
  },
  linux: {
    desktopEntry,
    categories: ['Utility'],
    snap: false,
    key
  },
  win32: {
    appxManifest,
    language: 'en-US',
    minimumVersion: '10.0.19045.0',
    targetVersion: '10.0.22621.0',
    subject,
    subjectName,
    thumbprint
  }
}
```

The options of a platform only apply to its own hosts, so a build can target several platforms at once with options that suit each. The `ios` options also apply to the iOS simulator.

The options of a platform can also set `runtime`, `icon`, `identifier` and `sign`, as their values can genuinely differ between platforms. For the hosts of that platform, they take the place of the top-level options:

```js
options = {
  runtime: 'bare-native/runtime',
  identifier: 'com.example.my-app',
  linux: { runtime: 'bare-gtk/runtime' },
  android: { identifier: 'com.example.my_app' }
}
```

`identifier` is required for apps and packages, either at the top level or for every platform built for. It is used as is, so it must be valid on the platforms it applies to.

`sign` defaults to `true` for `ios-arm64`, as an iPhone or iPad only runs signed code. This applies to apps, packages and executables alike. Pass `sign: false`, or `--no-sign`, to build for it and sign later. Signing a package for macOS or iOS requires `installerIdentity`, signing a package for Windows requires `subject`, and signing a package for Android requires `keystore`, `keystoreKey` and `keystorePassword`.

The Android manifest requests `android.permission.INTERNET`, and any other permissions listed in `android.permissions`. To change anything else, pass a template of your own as `android.manifest`, starting from [the default one](lib/assets/android/AndroidManifest.xml). A template is a JavaScript template literal, rendered with these variables:

| Variable         | Value                                                                     |
| :--------------- | :------------------------------------------------------------------------ |
| `name`           | The application name.                                                     |
| `identifier`     | The application identifier, used as the package name.                     |
| `version`        | The version, as `major.minor.patch`.                                      |
| `versionCode`    | The version as a number, as Android compares versions.                    |
| `description`    | The application description.                                              |
| `author`         | The application author.                                                   |
| `icon`           | The icon resource, or `null` without `resources`.                         |
| `activity`       | The class of the activity that runs the application.                      |
| `configChanges`  | The configuration changes the activity handles itself, separated by `\|`. |
| `minimumVersion` | The minimum SDK version.                                                  |
| `targetVersion`  | The target SDK version.                                                   |
| `permissions`    | The permissions to request, `android.permission.INTERNET` first.          |

The strings in the variables of an XML template, which are the `Info.plist`, `AndroidManifest.xml` and `AppxManifest.xml` templates, are escaped for XML, so they can be inserted as text or attribute values as they are.

A runtime must have a prebuild for every host in `hosts`, which is checked before anything is built.

`transforms` lists functions to pass each packed bundle through, in order, such as to lower or compress it. Each is called as `transform(bundle, context)`, where `context` is `{ hosts }`, and returns the bundle to use in its place, or a promise for it. A string names a module that exports such a function, resolved from `base`.

`readModule`, `listPrefix` and `resolveModule` change how modules are read, such as to build an entry point that is never written to disk. They are passed to both <https://github.com/holepunchto/bare-pack> and <https://github.com/holepunchto/bare-link>, and default to reading the file system.

`aliases` maps extensions that are not recognized to ones that are, such as `{ '.jsx': '.js' }`, as the option of <https://github.com/holepunchto/bare-module-traverse>. A module is typed and stored by the extension it is aliased to, so `readModule` must return source of that type.

`link` lists modules whose addons are linked into the application without the modules themselves being bundled. Use it for code the application loads by other means, such as a bundle it reads at runtime. `link` and `preflight` are not supported for executables.

#### `for await (const resource of executable(entry[, options]))`

Build standalone executables only, equivalent to `build(entry, { format: 'executable' })`. Importing `bare-build/executable` leaves out the code for apps and packages, which keeps bundles of tools that only need standalone executables small.

```js
const executable = require('bare-build/executable')
```

Options are the same as for `build()`, minus those that only apply to apps and packages.

#### `const identities = await identities([options])`

List the Apple code signing identities on this machine, each as `{ id, name }` with the SHA-1 `id` of the identity and its `name`, such as `Apple Development: Jane Doe (ABCDE12345)`. Either can be passed as `applicationIdentity` or `installerIdentity`. On other systems the list is empty.

```js
const identities = require('bare-build/apple/identities')
```

Options include:

```js
options = {
  keychain
}
```

#### `await sign(resource[, options])`

Sign the app, executable or other code at `resource` with `codesign`, as a build does when `sign` is set. The options have the same names and defaults as the options of `darwin` and `ios`. Without `entitlements`, they are taken from `provisioningProfile` if given. macOS only.

```js
const sign = require('bare-build/apple/sign')
```

Options include:

```js
options = {
  applicationIdentity: 'Apple Development',
  provisioningProfile,
  keychain,
  entitlements,
  hardenedRuntime: false
}
```

#### `await sign(resource[, options])`

Sign the app, executable or package at `resource` with `signtool`, as a build does when `sign` is set. The options have the same names as the options of `win32`. Without `subjectName` or `thumbprint`, the best certificate is picked. Windows only.

```js
const sign = require('bare-build/windows/sign')
```

Options include:

```js
options = {
  subjectName,
  thumbprint
}
```

## CLI

#### `bare-build [flags] <entry>`

Every option has a flag. The options of a platform have flags that start with the name of the platform, such as `--darwin-info-plist` for `darwin.infoPlist`. An option that takes a list, such as `linux.categories`, has a flag in the singular, such as `--linux-category`, that can be passed more than once.

Flags take precedence over the options read with `--config`, so a configuration module can hold the defaults of a project while flags change them for one build. Relative paths in a configuration module are relative to the module itself, while those in flags are relative to the current directory. Module specifiers, such as `runtime` and `transforms`, are resolved from `base` either way. The flags of the options that a platform can set over the top-level ones, such as `--linux-runtime`, take precedence over the top-level flags, such as `--runtime`, for the hosts of that platform.

Flags include:

```console
--version|-v                             Print the current version
--config <path>                          Read configuration options from a module
--name|-n <name>                         The application name
--app-version <version>                  The application version
--author <name>                          The name of the application author
--description <text>                     The description of the application
--base <path>                            The base path of the application (default: .)
--host <host>                            The host to target (default: the current host)
--out|-o <dir>                           The output directory
--preflight <path>                       The preflight entry point of the app
--defer <specifier>                      A module specifier to defer resolution of
--link <path>                            A module whose addons to link without bundling it
--transform <specifier>                  A module to pass the bundle through
--format <format>                        What to build: app, package or executable (default: app)
--runtime <specifier>                    The runtime to use
--icon|-i <path>                         The application icon
--identifier <id>                        The unique application identifier
--sign                                   Sign the application (default: only for ios-arm64)
--darwin-runtime <specifier>             The runtime to use
--darwin-icon <path>                     The application icon
--darwin-identifier <id>                 The unique application identifier
--darwin-sign                            Sign the application (default: only for ios-arm64)
--darwin-asset-catalog <path>            The asset catalog
--darwin-icon-name <name>                The icon name within the asset catalog
--darwin-info-plist <path>               The Info.plist template
--darwin-language <code>                 The development language
--darwin-minimum-version <version>       The minimum supported OS version
--darwin-application-identity <id>       The application signing identity
--darwin-installer-identity <id>         The installer signing identity
--darwin-provisioning-profile <path>     The provisioning profile
--darwin-keychain <name>                 The signing keychain
--darwin-entitlements <path>             The signing entitlements
--darwin-hardened-runtime                Enable the hardened runtime
--ios-runtime <specifier>                The runtime to use
--ios-icon <path>                        The application icon
--ios-identifier <id>                    The unique application identifier
--ios-sign                               Sign the application (default: only for ios-arm64)
--ios-asset-catalog <path>               The asset catalog
--ios-icon-name <name>                   The icon name within the asset catalog
--ios-info-plist <path>                  The Info.plist template
--ios-language <code>                    The development language
--ios-minimum-version <version>          The minimum supported OS version
--ios-application-identity <id>          The application signing identity
--ios-installer-identity <id>            The installer signing identity
--ios-provisioning-profile <path>        The provisioning profile
--ios-keychain <name>                    The signing keychain
--ios-entitlements <path>                The signing entitlements
--android-runtime <specifier>            The runtime to use
--android-icon <path>                    The application icon
--android-identifier <id>                The unique application identifier
--android-sign                           Sign the application (default: only for ios-arm64)
--android-manifest <path>                The AndroidManifest.xml template
--android-permission <name>              A permission to request
--android-resources <path>               The resources directory
--android-minimum-version <version>      The minimum supported SDK version
--android-target-version <version>       The target SDK version
--android-keystore <path>                The Java-based keystore file
--android-keystore-key <name>            The name of the key within the keystore
--android-keystore-password <password>   The password to the keystore
--linux-runtime <specifier>              The runtime to use
--linux-icon <path>                      The application icon
--linux-identifier <id>                  The unique application identifier
--linux-sign                             Sign the application (default: only for ios-arm64)
--linux-desktop-entry <path>             The desktop entry template
--linux-category <name>                  A desktop entry category
--linux-snap                             Apply compatibility patches for Snap
--linux-key <hash>                       The GPG signing key
--win32-runtime <specifier>              The runtime to use
--win32-icon <path>                      The application icon
--win32-identifier <id>                  The unique application identifier
--win32-sign                             Sign the application (default: only for ios-arm64)
--win32-appx-manifest <path>             The AppxManifest.xml template
--win32-language <code>                  The resource language code
--win32-minimum-version <version>        The minimum supported OS version
--win32-target-version <version>         The target OS version
--win32-subject <id>                     The signing subject
--win32-subject-name <name>              The signing subject friendly name
--win32-thumbprint <sha1>                The signing subject thumbprint
--help|-h                                Show help
```

## License

Apache-2.0
