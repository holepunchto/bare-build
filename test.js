const test = require('brittle')
const fs = require('fs')
const packFs = require('bare-pack/fs')
const path = require('path')
const { pathToFileURL } = require('url')
const { isMac, isLinux, platform, arch } = require('which-runtime')
const { version: os } = require('bare-os/package')
const build = require('.')
const executable = require('./executable')
const prebuilds = require('./lib/prebuilds')
const { MachO } = require('bare-lief')
const { paths, run } = require('./test/helpers')

const fixtures = path.resolve(__dirname, 'test', 'fixtures')

const host = `${platform}-${arch}`

const identifier = 'com.example.MyApp'

// The hosts whose executables this machine can also run
const native = new Set([
  'darwin-arm64',
  'darwin-x64',
  'linux-arm64',
  'linux-x64',
  'win32-arm64',
  'win32-x64'
])

test('basic, darwin-arm64', async (t) => {
  const out = await t.tmp()
  const result = []

  for await (const resource of build(path.join(fixtures, 'basic', 'app.js'), {
    out,
    base: path.join(fixtures, 'basic'),
    identifier,
    hosts: ['darwin-arm64']
  })) {
    result.push(path.relative(path.join(out, 'darwin'), resource.path))
  }

  t.alike(
    result,
    paths([
      'My App.app/Contents/MacOS/My App',
      'My App.app/Contents/Info.plist',
      'My App.app/Contents/PkgInfo',
      'My App.app/Contents/Resources/app.bundle',
      'My App.app/Contents/Resources/app.png',
      'My App.app'
    ])
  )
})

test('basic, darwin-arm64, preflight', async (t) => {
  const out = await t.tmp()
  const result = []

  for await (const resource of build(path.join(fixtures, 'basic', 'app.js'), {
    out,
    base: path.join(fixtures, 'basic'),
    identifier,
    preflight: path.join(fixtures, 'basic', 'preflight.js'),
    hosts: ['darwin-arm64']
  })) {
    result.push(path.relative(path.join(out, 'darwin'), resource.path))
  }

  t.alike(
    result,
    paths([
      'My App.app/Contents/MacOS/My App',
      'My App.app/Contents/Info.plist',
      'My App.app/Contents/PkgInfo',
      'My App.app/Contents/Resources/app.bundle',
      'My App.app/Contents/Resources/preflight.bundle',
      'My App.app/Contents/Resources/app.png',
      'My App.app'
    ])
  )
})

test('basic, darwin-arm64, package', { skip: !isMac }, async (t) => {
  const out = await t.tmp()
  const result = []

  for await (const resource of build(path.join(fixtures, 'basic', 'app.js'), {
    out,
    base: path.join(fixtures, 'basic'),
    identifier,
    format: 'package',
    hosts: ['darwin-arm64']
  })) {
    result.push(path.relative(path.join(out, 'darwin'), resource.path))
  }

  t.alike(result.slice(-1), paths(['My App.pkg']))
})

test('basic, darwin-arm64, executable', async (t) => {
  const out = await t.tmp()
  const result = []

  for await (const resource of build(path.join(fixtures, 'basic', 'app.js'), {
    out,
    base: path.join(fixtures, 'basic'),
    format: 'executable',
    hosts: ['darwin-arm64']
  })) {
    result.push(path.relative(path.join(out, 'darwin'), resource.path))
  }

  t.alike(result, paths(['my-app']))
})

test('basic, ios-arm64', async (t) => {
  const out = await t.tmp()
  const result = []

  for await (const resource of build(path.join(fixtures, 'basic', 'app.js'), {
    out,
    base: path.join(fixtures, 'basic'),
    identifier,
    sign: false,
    hosts: ['ios-arm64']
  })) {
    result.push(path.relative(path.join(out, 'ios'), resource.path))
  }

  t.alike(
    result,
    paths([
      'My App.app/My App',
      'My App.app/Info.plist',
      'My App.app/PkgInfo',
      'My App.app/app.bundle',
      'My App.app/app.png',
      'My App.app'
    ])
  )
})

test('basic, ios-arm64, preflight', async (t) => {
  const out = await t.tmp()
  const result = []

  for await (const resource of build(path.join(fixtures, 'basic', 'app.js'), {
    out,
    base: path.join(fixtures, 'basic'),
    identifier,
    preflight: path.join(fixtures, 'basic', 'preflight.js'),
    sign: false,
    hosts: ['ios-arm64']
  })) {
    result.push(path.relative(path.join(out, 'ios'), resource.path))
  }

  t.alike(
    result,
    paths([
      'My App.app/My App',
      'My App.app/Info.plist',
      'My App.app/PkgInfo',
      'My App.app/app.bundle',
      'My App.app/preflight.bundle',
      'My App.app/app.png',
      'My App.app'
    ])
  )
})

test('basic, ios-arm64, package', { skip: !isMac }, async (t) => {
  const out = await t.tmp()
  const result = []

  for await (const resource of build(path.join(fixtures, 'basic', 'app.js'), {
    out,
    base: path.join(fixtures, 'basic'),
    identifier,
    format: 'package',
    sign: false,
    hosts: ['ios-arm64']
  })) {
    result.push(path.relative(path.join(out, 'ios'), resource.path))
  }

  t.alike(result.slice(-1), paths(['My App.pkg']))
})

test('basic, ios-arm64, executable', async (t) => {
  const out = await t.tmp()
  const result = []

  for await (const resource of build(path.join(fixtures, 'basic', 'app.js'), {
    out,
    base: path.join(fixtures, 'basic'),
    format: 'executable',
    sign: false,
    hosts: ['ios-arm64']
  })) {
    result.push(path.relative(path.join(out, 'ios'), resource.path))
  }

  t.alike(result, paths(['my-app']))
})

test('basic, linux-arm64', async (t) => {
  const out = await t.tmp()
  const result = []

  for await (const resource of build(path.join(fixtures, 'basic', 'app.js'), {
    out,
    base: path.join(fixtures, 'basic'),
    identifier,
    hosts: ['linux-arm64']
  })) {
    result.push(path.relative(path.join(out, 'linux-arm64'), resource.path))
  }

  t.alike(
    result,
    paths([
      'My App.AppDir/usr/bin/my-app',
      'My App.AppDir/usr/share/applications/my-app.desktop',
      'My App.AppDir/usr/share/my-app/app.bundle',
      'My App.AppDir/usr/share/icons/hicolor/512x512/apps/my-app.png',
      'My App.AppDir'
    ])
  )
})

test('basic, linux-arm64, preflight', async (t) => {
  const out = await t.tmp()
  const result = []

  for await (const resource of build(path.join(fixtures, 'basic', 'app.js'), {
    out,
    base: path.join(fixtures, 'basic'),
    identifier,
    preflight: path.join(fixtures, 'basic', 'preflight.js'),
    hosts: ['linux-arm64']
  })) {
    result.push(path.relative(path.join(out, 'linux-arm64'), resource.path))
  }

  t.alike(
    result,
    paths([
      'My App.AppDir/usr/bin/my-app',
      'My App.AppDir/usr/share/applications/my-app.desktop',
      'My App.AppDir/usr/share/my-app/app.bundle',
      'My App.AppDir/usr/share/my-app/preflight.bundle',
      'My App.AppDir/usr/share/icons/hicolor/512x512/apps/my-app.png',
      'My App.AppDir'
    ])
  )
})

test('basic, linux-arm64, package', { skip: !isLinux }, async (t) => {
  const out = await t.tmp()
  const result = []

  for await (const resource of build(path.join(fixtures, 'basic', 'app.js'), {
    out,
    base: path.join(fixtures, 'basic'),
    identifier,
    format: 'package',
    hosts: ['linux-arm64']
  })) {
    result.push(path.relative(path.join(out, 'linux-arm64'), resource.path))
  }

  t.alike(result.slice(-1), paths(['My App.AppImage']))
})

test('basic, linux-arm64, executable', async (t) => {
  const out = await t.tmp()
  const result = []

  for await (const resource of build(path.join(fixtures, 'basic', 'app.js'), {
    out,
    base: path.join(fixtures, 'basic'),
    format: 'executable',
    hosts: ['linux-arm64']
  })) {
    result.push(path.relative(path.join(out, 'linux-arm64'), resource.path))
  }

  t.alike(result, paths(['my-app']))
})

test('basic, android-arm64, executable', async (t) => {
  const out = await t.tmp()
  const result = []

  for await (const resource of build(path.join(fixtures, 'basic', 'app.js'), {
    out,
    base: path.join(fixtures, 'basic'),
    format: 'executable',
    hosts: ['android-arm64']
  })) {
    result.push(path.relative(path.join(out, 'android-arm64'), resource.path))
  }

  t.alike(result, paths(['my-app']))
})

test('basic, win32-arm64', async (t) => {
  const out = await t.tmp()
  const result = []

  for await (const resource of build(path.join(fixtures, 'basic', 'app.js'), {
    out,
    base: path.join(fixtures, 'basic'),
    identifier,
    hosts: ['win32-arm64']
  })) {
    result.push(path.relative(path.join(out, 'win32-arm64'), resource.path))
  }

  t.alike(
    result,
    paths([
      'My App/App/My App.exe',
      'My App/App/app.bundle',
      'My App/AppxManifest.xml',
      'My App/Assets/Logo.png',
      'My App'
    ])
  )
})

test('basic, win32-arm64, preflight', async (t) => {
  const out = await t.tmp()
  const result = []

  for await (const resource of build(path.join(fixtures, 'basic', 'app.js'), {
    out,
    base: path.join(fixtures, 'basic'),
    identifier,
    preflight: path.join(fixtures, 'basic', 'preflight.js'),
    hosts: ['win32-arm64']
  })) {
    result.push(path.relative(path.join(out, 'win32-arm64'), resource.path))
  }

  t.alike(
    result,
    paths([
      'My App/App/My App.exe',
      'My App/App/app.bundle',
      'My App/App/preflight.bundle',
      'My App/AppxManifest.xml',
      'My App/Assets/Logo.png',
      'My App'
    ])
  )
})

test('basic, win32-arm64, executable', async (t) => {
  const out = await t.tmp()
  const result = []

  for await (const resource of build(path.join(fixtures, 'basic', 'app.js'), {
    out,
    base: path.join(fixtures, 'basic'),
    format: 'executable',
    hosts: ['win32-arm64']
  })) {
    result.push(path.relative(path.join(out, 'win32-arm64'), resource.path))
  }

  t.alike(result, paths(['my-app.exe']))
})

// Runs the executable rather than just inspecting what was emitted: the runtime
// may hold a valid stdout handle yet still redirect it away, which no assertion
// about the built files can catch.
test('basic, executable, stdout', { skip: !native.has(host) }, async (t) => {
  const out = await t.tmp()

  let executable

  for await (const resource of build(path.join(fixtures, 'basic', 'app.js'), {
    out,
    base: path.join(fixtures, 'basic'),
    format: 'executable',
    hosts: [host]
  })) {
    executable = resource.path
  }

  const { code, stdout, stderr } = await run(executable)

  t.is(stderr, '') // A crashing runtime still exits 0, so assert this first
  t.is(code, 0)
  t.is(stdout.trim(), 'Hello world')
})

test(
  'a build passes the bundle through its transforms in order',
  { skip: !native.has(host) },
  async (t) => {
    const out = await t.tmp()

    const contexts = []

    const append = (source) => (bundle, context) => {
      contexts.push(context)

      for (const key of bundle.keys()) {
        if (key.endsWith('/app.js')) bundle.write(key, bundle.read(key) + source)
      }

      return bundle
    }

    let executable

    for await (const resource of build(path.join(fixtures, 'basic', 'app.js'), {
      out,
      base: path.join(fixtures, 'basic'),
      format: 'executable',
      hosts: [host],
      transforms: [
        append("\nconsole.log('first')"),
        append("\nconsole.log('second')"),
        path.join(fixtures, 'transform.js')
      ]
    })) {
      executable = resource.path
    }

    const { stdout, stderr } = await run(executable)

    t.is(stderr, '')
    t.alike(stdout.trim().split(/\r?\n/), ['Hello world', 'first', 'second', 'third'])
    t.alike(contexts[0], { hosts: [host] })
  }
)

test('an entry that is read from memory has its addons linked', async (t) => {
  const out = await t.tmp()
  const result = []

  const entry = path.join(fixtures, 'addon', 'virtual.js')

  for await (const resource of build(entry, {
    out,
    base: path.join(fixtures, 'addon'),
    identifier,
    hosts: ['darwin-arm64'],
    readModule(url) {
      if (url.href === pathToFileURL(entry).href) return "require('bare-os')"

      return packFs.readModule(url)
    }
  })) {
    result.push(path.relative(path.join(out, 'darwin'), resource.path))
  }

  t.ok(result.includes(path.normalize(`My App.app/Contents/Frameworks/bare-os.${os}.framework`)))
  t.ok(result.includes(path.normalize('My App.app')))
})

test(
  'a module is stored under the extension it is aliased to',
  { skip: !native.has(host) },
  async (t) => {
    const out = await t.tmp()

    const entry = path.join(fixtures, 'basic', 'app.jsx')

    let executable

    for await (const resource of build(entry, {
      out,
      base: path.join(fixtures, 'basic'),
      format: 'executable',
      hosts: [host],
      aliases: { '.jsx': '.js' },
      readModule(url) {
        if (url.href === pathToFileURL(entry).href) return 'console.log(__filename.slice(-7))'

        return packFs.readModule(url)
      }
    })) {
      executable = resource.path
    }

    const { stdout, stderr } = await run(executable)

    t.is(stderr, '')
    t.is(stdout.trim(), '/app.js')
  }
)

test('addon, darwin-arm64', async (t) => {
  const out = await t.tmp()
  const result = []

  for await (const resource of build(path.join(fixtures, 'addon', 'app.js'), {
    out,
    base: path.join(fixtures, 'addon'),
    identifier,
    hosts: ['darwin-arm64']
  })) {
    result.push(path.relative(path.join(out, 'darwin'), resource.path))
  }

  t.alike(
    result,
    paths([
      `My App.app/Contents/Frameworks/bare-os.${os}.framework/Versions/A/bare-os.${os}`,
      `My App.app/Contents/Frameworks/bare-os.${os}.framework/Versions/A/Resources/Info.plist`,
      `My App.app/Contents/Frameworks/bare-os.${os}.framework`,
      'My App.app/Contents/MacOS/My App',
      'My App.app/Contents/Info.plist',
      'My App.app/Contents/PkgInfo',
      'My App.app/Contents/Resources/app.bundle',
      'My App.app/Contents/Resources/app.png',
      'My App.app'
    ])
  )
})

test('addon, darwin-arm64, link', async (t) => {
  const out = await t.tmp()
  const result = []

  for await (const resource of build(path.join(fixtures, 'addon', 'host.js'), {
    out,
    base: path.join(fixtures, 'addon'),
    identifier,
    hosts: ['darwin-arm64'],
    link: [path.join(fixtures, 'addon', 'app.js')]
  })) {
    result.push(path.relative(path.join(out, 'darwin'), resource.path))
  }

  t.alike(
    result,
    paths([
      `My App.app/Contents/Frameworks/bare-os.${os}.framework/Versions/A/bare-os.${os}`,
      `My App.app/Contents/Frameworks/bare-os.${os}.framework/Versions/A/Resources/Info.plist`,
      `My App.app/Contents/Frameworks/bare-os.${os}.framework`,
      'My App.app/Contents/MacOS/My App',
      'My App.app/Contents/Info.plist',
      'My App.app/Contents/PkgInfo',
      'My App.app/Contents/Resources/app.bundle',
      'My App.app/Contents/Resources/app.png',
      'My App.app'
    ])
  )
})

test('addon, ios-arm64', async (t) => {
  const out = await t.tmp()
  const result = []

  for await (const resource of build(path.join(fixtures, 'addon', 'app.js'), {
    out,
    base: path.join(fixtures, 'addon'),
    identifier,
    sign: false,
    hosts: ['ios-arm64']
  })) {
    result.push(path.relative(path.join(out, 'ios'), resource.path))
  }

  t.alike(
    result,
    paths([
      `My App.app/Frameworks/bare-os.${os}.framework/bare-os.${os}`,
      `My App.app/Frameworks/bare-os.${os}.framework/Info.plist`,
      `My App.app/Frameworks/bare-os.${os}.framework`,
      'My App.app/My App',
      'My App.app/Info.plist',
      'My App.app/PkgInfo',
      'My App.app/app.bundle',
      'My App.app/app.png',
      'My App.app'
    ])
  )
})

test('addon, linux-arm64', async (t) => {
  const out = await t.tmp()
  const result = []

  for await (const resource of build(path.join(fixtures, 'addon', 'app.js'), {
    out,
    base: path.join(fixtures, 'addon'),
    identifier,
    hosts: ['linux-arm64']
  })) {
    result.push(path.relative(path.join(out, 'linux-arm64'), resource.path))
  }

  t.alike(
    result,
    paths([
      `My App.AppDir/usr/lib/libbare-os.${os}.so`,
      'My App.AppDir/usr/bin/my-app',
      'My App.AppDir/usr/share/applications/my-app.desktop',
      'My App.AppDir/usr/share/my-app/app.bundle',
      'My App.AppDir/usr/share/icons/hicolor/512x512/apps/my-app.png',
      'My App.AppDir'
    ])
  )
})

test('addon, win32-arm64', async (t) => {
  const out = await t.tmp()
  const result = []

  for await (const resource of build(path.join(fixtures, 'addon', 'app.js'), {
    out,
    base: path.join(fixtures, 'addon'),
    identifier,
    hosts: ['win32-arm64']
  })) {
    result.push(path.relative(path.join(out, 'win32-arm64'), resource.path))
  }

  t.alike(
    result,
    paths([
      `My App/App/bare-os-${os}.dll`,
      'My App/App/My App.exe',
      'My App/App/app.bundle',
      'My App/AppxManifest.xml',
      'My App/Assets/Logo.png',
      'My App'
    ])
  )
})

// Runs the executable rather than just inspecting what was emitted: addons are
// unpacked from the bundle to disk at startup and can only be loaded from there
// if the runtime forwards its own module protocol.
//
// The base is the repository root as the fixture's dependencies are hoisted
// there.
test('addon, executable, load', { skip: !native.has(host) }, async (t) => {
  const out = await t.tmp()

  let executable

  for await (const resource of build(path.join(fixtures, 'addon', 'app.js'), {
    out,
    base: __dirname,
    format: 'executable',
    hosts: [host]
  })) {
    executable = resource.path
  }

  const { code, stdout, stderr } = await run(executable)

  t.is(stderr, '') // A crashing runtime still exits 0, so assert this first
  t.is(code, 0)
  t.is(stdout.trim(), platform)
})

test('asset, darwin-arm64', async (t) => {
  const out = await t.tmp()
  const result = []

  for await (const resource of build(path.join(fixtures, 'asset', 'app.js'), {
    out,
    base: path.join(fixtures, 'asset'),
    identifier,
    hosts: ['darwin-arm64']
  })) {
    result.push(path.relative(path.join(out, 'darwin'), resource.path))
  }

  t.alike(
    result,
    paths([
      'My App.app/Contents/MacOS/My App',
      'My App.app/Contents/Info.plist',
      'My App.app/Contents/PkgInfo',
      'My App.app/Contents/Resources/app/foo.txt',
      'My App.app/Contents/Resources/app.bundle',
      'My App.app/Contents/Resources/app.png',
      'My App.app'
    ])
  )
})

test('asset, ios-arm64', async (t) => {
  const out = await t.tmp()
  const result = []

  for await (const resource of build(path.join(fixtures, 'asset', 'app.js'), {
    out,
    base: path.join(fixtures, 'asset'),
    identifier,
    sign: false,
    hosts: ['ios-arm64']
  })) {
    result.push(path.relative(path.join(out, 'ios'), resource.path))
  }

  t.alike(
    result,
    paths([
      'My App.app/My App',
      'My App.app/Info.plist',
      'My App.app/PkgInfo',
      'My App.app/app/foo.txt',
      'My App.app/app.bundle',
      'My App.app/app.png',
      'My App.app'
    ])
  )
})

test('asset, linux-arm64', async (t) => {
  const out = await t.tmp()
  const result = []

  for await (const resource of build(path.join(fixtures, 'asset', 'app.js'), {
    out,
    base: path.join(fixtures, 'asset'),
    identifier,
    hosts: ['linux-arm64']
  })) {
    result.push(path.relative(path.join(out, 'linux-arm64'), resource.path))
  }

  t.alike(
    result,
    paths([
      'My App.AppDir/usr/bin/my-app',
      'My App.AppDir/usr/share/applications/my-app.desktop',
      'My App.AppDir/usr/share/my-app/app/foo.txt',
      'My App.AppDir/usr/share/my-app/app.bundle',
      'My App.AppDir/usr/share/icons/hicolor/512x512/apps/my-app.png',
      'My App.AppDir'
    ])
  )
})

test('asset, win32-arm64', async (t) => {
  const out = await t.tmp()
  const result = []

  for await (const resource of build(path.join(fixtures, 'asset', 'app.js'), {
    out,
    base: path.join(fixtures, 'asset'),
    identifier,
    hosts: ['win32-arm64']
  })) {
    result.push(path.relative(path.join(out, 'win32-arm64'), resource.path))
  }

  t.alike(
    result,
    paths([
      'My App/App/My App.exe',
      'My App/App/app/foo.txt',
      'My App/App/app.bundle',
      'My App/AppxManifest.xml',
      'My App/Assets/Logo.png',
      'My App'
    ])
  )
})

test('the build yields what it made', async (t) => {
  const out = await t.tmp()

  const result = await artifacts(
    build(path.join(fixtures, 'basic', 'app.js'), {
      out,
      base: path.join(fixtures, 'basic'),
      identifier,
      sign: false,
      hosts: ['darwin-arm64', 'ios-arm64']
    })
  )

  t.alike(
    result.map((resource) => [resource.type, path.relative(out, resource.path)]),
    [
      ['app', path.normalize('darwin/My App.app')],
      ['app', path.normalize('ios/My App.app')]
    ]
  )
})

test('a build replaces the app it built before', async (t) => {
  const out = await t.tmp()

  const opts = { out, base: path.join(fixtures, 'basic'), identifier, hosts: ['darwin-arm64'] }

  const [app] = await artifacts(build(path.join(fixtures, 'basic', 'app.js'), opts))

  fs.writeFileSync(path.join(app.path, 'stale.txt'), 'left over')

  await artifacts(build(path.join(fixtures, 'basic', 'app.js'), opts))

  t.absent(fs.existsSync(path.join(app.path, 'stale.txt')))
})

// Runs the executable, as a module packed from outside of the base has to be
// mounted where the runtime can still reach it.
test('a dependency reached through a symlink', { skip: !native.has(host) }, async (t) => {
  const root = await t.tmp()

  const base = path.join(root, 'app')
  const modules = path.join(root, 'store', 'node_modules')

  const files = {
    [path.join(base, 'package.json')]: '{ "name": "app", "version": "1.0.0", "main": "app.js" }',
    [path.join(base, 'app.js')]: "console.log(require('dep'))\n",
    [path.join(modules, 'dep', 'package.json')]: '{ "name": "dep", "version": "1.0.0" }',
    [path.join(modules, 'dep', 'index.js')]: "module.exports = require('inner')\n",
    [path.join(modules, 'inner', 'package.json')]: '{ "name": "inner", "version": "1.0.0" }',
    [path.join(modules, 'inner', 'index.js')]: "module.exports = 'Hello inner'\n"
  }

  for (const file in files) {
    fs.mkdirSync(path.dirname(file), { recursive: true })
    fs.writeFileSync(file, files[file])
  }

  // As a package manager links a dependency whose own dependencies are next to
  // it rather than inside of it.
  fs.mkdirSync(path.join(base, 'node_modules'))
  fs.symlinkSync(path.join(modules, 'dep'), path.join(base, 'node_modules', 'dep'), 'junction')

  const [executable] = await artifacts(
    build(path.join(base, 'app.js'), {
      out: path.join(root, 'out'),
      base,
      format: 'executable',
      hosts: [host]
    })
  )

  const { code, stdout, stderr } = await run(executable.path)

  t.is(stderr, '')
  t.is(code, 0)
  t.is(stdout.trim(), 'Hello inner')
})

test('a build leaves a directory it did not make alone', async (t) => {
  const out = await t.tmp()

  const unrelated = path.join(out, 'win32-arm64', 'My App', 'notes.txt')

  fs.mkdirSync(path.dirname(unrelated), { recursive: true })
  fs.writeFileSync(unrelated, 'not a build')

  await artifacts(
    build(path.join(fixtures, 'basic', 'app.js'), {
      out,
      base: path.join(fixtures, 'basic'),
      identifier,
      hosts: ['win32-arm64']
    })
  )

  t.ok(fs.existsSync(unrelated))
})

test('executables for different platforms do not overwrite each other', async (t) => {
  const out = await t.tmp()

  const result = await artifacts(
    build(path.join(fixtures, 'basic', 'app.js'), {
      out,
      base: path.join(fixtures, 'basic'),
      format: 'executable',
      hosts: ['darwin-arm64', 'linux-arm64', 'android-arm64']
    })
  )

  t.alike(
    result.map((resource) => path.relative(out, resource.path)),
    paths(['darwin/my-app', 'linux-arm64/my-app', 'android-arm64/my-app'])
  )
})

test('the options of a platform apply only to its hosts', async (t) => {
  const out = await t.tmp()

  const [darwin, ios] = await artifacts(
    build(path.join(fixtures, 'basic', 'app.js'), {
      out,
      base: path.join(fixtures, 'basic'),
      identifier,
      sign: false,
      hosts: ['darwin-arm64', 'ios-arm64'],
      darwin: { minimumVersion: '14.0' },
      ios: { minimumVersion: '17.0' }
    })
  )

  const darwinPlist = fs.readFileSync(path.join(darwin.path, 'Contents', 'Info.plist'), 'utf8')
  const iosPlist = fs.readFileSync(path.join(ios.path, 'Info.plist'), 'utf8')

  t.ok(darwinPlist.includes('<key>LSMinimumSystemVersion</key>\n  <string>14.0</string>'))
  t.ok(iosPlist.includes('<key>MinimumOSVersion</key>\n  <string>17.0</string>'))
})

test('an app requires an identifier', async (t) => {
  await t.exception(
    artifacts(
      build(path.join(fixtures, 'basic', 'app.js'), {
        out: await t.tmp(),
        base: path.join(fixtures, 'basic'),
        hosts: ['darwin-arm64']
      })
    ),
    /Option `identifier` or `darwin.identifier` is required/
  )
})

test('an app requires a semantic version', async (t) => {
  await t.exception(
    artifacts(
      build(path.join(fixtures, 'basic', 'app.js'), {
        out: await t.tmp(),
        base: path.join(fixtures, 'basic'),
        hosts: ['darwin-arm64'],
        identifier,
        version: '1.0'
      })
    ),
    /Option `version` must be a semantic version, got '1.0'/
  )
})

test('the author is the name in package.json', async (t) => {
  for (const author of [
    'Jane Doe <jane@example.com> (https://example.com)',
    { name: 'Jane Doe', email: 'jane@example.com' }
  ]) {
    const base = await t.tmp()

    fs.cpSync(path.join(fixtures, 'basic'), base, { recursive: true })

    const pkg = JSON.parse(fs.readFileSync(path.join(base, 'package.json')))

    fs.writeFileSync(path.join(base, 'package.json'), JSON.stringify({ ...pkg, author }))

    const out = await t.tmp()

    await artifacts(
      build(path.join(base, 'app.js'), { out, base, identifier, hosts: ['darwin-arm64'] })
    )

    const info = fs.readFileSync(path.join(out, 'darwin/My App.app/Contents/Info.plist'), 'utf8')

    t.ok(info.includes('<key>NSHumanReadableCopyright</key>\n  <string>Jane Doe</string>'))
  }
})

test('strings are escaped for XML', async (t) => {
  const out = await t.tmp()

  await artifacts(
    build(path.join(fixtures, 'basic', 'app.js'), {
      out,
      base: path.join(fixtures, 'basic'),
      identifier,
      hosts: ['darwin-arm64'],
      name: 'Tom & Jerry',
      author: '<Hanna-Barbera>'
    })
  )

  const info = fs.readFileSync(path.join(out, 'darwin/Tom & Jerry.app/Contents/Info.plist'), 'utf8')

  t.ok(info.includes('<string>Tom &amp; Jerry</string>'))
  t.ok(info.includes('<string>&lt;Hanna-Barbera&gt;</string>'))
})

test('signing an Apple package requires an installer identity', async (t) => {
  await t.exception(
    artifacts(
      build(path.join(fixtures, 'basic', 'app.js'), {
        out: await t.tmp(),
        base: path.join(fixtures, 'basic'),
        identifier,
        format: 'package',
        sign: true,
        hosts: ['darwin-arm64']
      })
    ),
    /Option `darwin.installerIdentity` is required to sign a package/
  )
})

test('signing options are checked before anything is built', async (t) => {
  const out = await t.tmp()

  await t.exception(
    artifacts(
      build(path.join(fixtures, 'basic', 'app.js'), {
        out,
        base: path.join(fixtures, 'basic'),
        identifier,
        format: 'package',
        sign: true,
        hosts: ['darwin-arm64', 'android-arm64'],
        darwin: { installerIdentity: 'Developer ID Installer' }
      })
    ),
    /Option `android.keystore` is required to sign a package/
  )

  t.alike(fs.readdirSync(out), [])
})

test('a runtime without a prebuild for a host', async (t) => {
  const out = await t.tmp()

  await t.exception(
    artifacts(
      build(path.join(fixtures, 'basic', 'app.js'), {
        out,
        base: path.join(fixtures, 'basic'),
        format: 'executable',
        hosts: ['darwin-arm64', 'linux-x64'],
        runtime: { prebuilds: { 'darwin-arm64': () => ({ type: 'executable', path: '' }) } }
      })
    ),
    /Runtime has no prebuild for 'linux-x64'/
  )

  t.alike(fs.readdirSync(out), [])
})

test('a prebuild with dependencies that the build cannot ship', async (t) => {
  const out = await t.tmp()

  const prebuild = () => ({ type: 'executable', path: '', dependencies: ['libdependency.so'] })

  await t.exception(
    artifacts(
      build(path.join(fixtures, 'basic', 'app.js'), {
        out,
        base: path.join(fixtures, 'basic'),
        format: 'executable',
        hosts: ['win32-x64'],
        runtime: { prebuilds: { 'win32-x64': prebuild } }
      })
    ),
    /Runtime has dependencies for 'win32-x64' that the `executable` format can't ship/
  )

  t.alike(fs.readdirSync(out), [])
})

test('a darwin app ships the frameworks of its runtime for all of its hosts', async (t) => {
  const tmp = await t.tmp()
  const out = path.join(tmp, 'out')

  const hosts = ['darwin-arm64', 'darwin-x64']

  const runtime = { prebuilds: {} }

  for (const host of hosts) {
    const framework = path.join(tmp, host, 'Dependency.framework')

    fs.mkdirSync(path.join(framework, 'Versions', 'A', 'Resources'), { recursive: true })
    fs.copyFileSync(prebuilds[host]().path, path.join(framework, 'Versions', 'A', 'Dependency'))
    fs.writeFileSync(
      path.join(framework, 'Versions', 'A', 'Resources', 'Info.plist'),
      frameworkPropertyList
    )
    fs.symlinkSync('A', path.join(framework, 'Versions', 'Current'))
    fs.symlinkSync('Versions/Current/Dependency', path.join(framework, 'Dependency'))
    fs.symlinkSync('Versions/Current/Resources', path.join(framework, 'Resources'))

    runtime.prebuilds[host] = () => ({ ...prebuilds[host](), dependencies: [framework] })
  }

  const result = []

  for await (const resource of build(path.join(fixtures, 'basic', 'app.js'), {
    out,
    base: path.join(fixtures, 'basic'),
    identifier,
    hosts,
    runtime
  })) {
    result.push(path.relative(path.join(out, 'darwin'), resource.path))
  }

  const framework = path.join(
    out,
    'darwin',
    'My App.app',
    'Contents',
    'Frameworks',
    'Dependency.framework'
  )

  t.ok(result.includes(path.join('My App.app', 'Contents', 'Frameworks', 'Dependency.framework')))
  t.ok(fs.lstatSync(path.join(framework, 'Dependency')).isSymbolicLink(), 'keeps the symlinks')
  t.is(
    [...MachO.FatBinary.parse(fs.readFileSync(path.join(framework, 'Dependency')))].length,
    2,
    'merges the binaries of the hosts'
  )
})

test('a linux app ships the shared libraries of its runtime', async (t) => {
  const tmp = await t.tmp()
  const out = path.join(tmp, 'out')

  const library = path.join(tmp, 'libdependency.so')
  fs.writeFileSync(library, 'library')

  const prebuild = () => ({ ...prebuilds['linux-arm64'](), dependencies: [library] })

  const result = []

  for await (const resource of build(path.join(fixtures, 'basic', 'app.js'), {
    out,
    base: path.join(fixtures, 'basic'),
    identifier,
    hosts: ['linux-arm64'],
    runtime: { prebuilds: { 'linux-arm64': prebuild } }
  })) {
    result.push(path.relative(path.join(out, 'linux-arm64'), resource.path))
  }

  const shipped = path.join('My App.AppDir', 'usr', 'lib', 'libdependency.so')

  t.ok(result.includes(shipped))
  t.is(fs.readFileSync(path.join(out, 'linux-arm64', shipped), 'utf8'), 'library')
})

test('an executable does not support a preflight or linked modules', async (t) => {
  const entry = path.join(fixtures, 'basic', 'app.js')
  const opts = { out: await t.tmp(), base: path.join(fixtures, 'basic') }

  await t.exception(
    artifacts(executable(entry, { ...opts, preflight: entry })),
    /Option `preflight` is not supported for executables/
  )

  await t.exception(
    artifacts(executable(entry, { ...opts, link: [entry] })),
    /Option `link` is not supported for executables/
  )
})

test('a platform overrides only the options that can differ between platforms', async (t) => {
  const out = await t.tmp()

  const [darwin, ios] = await artifacts(
    build(path.join(fixtures, 'basic', 'app.js'), {
      out,
      base: path.join(fixtures, 'basic'),
      identifier,
      sign: false,
      hosts: ['darwin-arm64', 'ios-arm64'],
      darwin: { name: 'Other App' },
      ios: { identifier: 'com.example.MyApp.ios' }
    })
  )

  t.is(path.basename(darwin.path), 'My App.app')

  const darwinPlist = fs.readFileSync(path.join(darwin.path, 'Contents', 'Info.plist'), 'utf8')
  const iosPlist = fs.readFileSync(path.join(ios.path, 'Info.plist'), 'utf8')

  t.ok(darwinPlist.includes(`<string>${identifier}</string>`))
  t.ok(iosPlist.includes('<string>com.example.MyApp.ios</string>'))
})

test('the runtime of a platform must have a prebuild for its hosts', async (t) => {
  const out = await t.tmp()

  await t.exception(
    artifacts(
      build(path.join(fixtures, 'basic', 'app.js'), {
        out,
        base: path.join(fixtures, 'basic'),
        format: 'executable',
        hosts: ['darwin-arm64', 'linux-x64'],
        runtime: {
          prebuilds: {
            'darwin-arm64': () => ({ type: 'executable', path: '' }),
            'linux-x64': () => ({ type: 'executable', path: '' })
          }
        },
        linux: { runtime: { prebuilds: {} } }
      })
    ),
    /Runtime has no prebuild for 'linux-x64'/
  )

  t.alike(fs.readdirSync(out), [])
})

test('a runtime declares the minimum version of a platform', async (t) => {
  const minimumVersion = async (declared) => {
    const [app] = await artifacts(
      build(path.join(fixtures, 'basic', 'app.js'), {
        out: await t.tmp(),
        base: path.join(fixtures, 'basic'),
        identifier,
        hosts: ['darwin-arm64'],
        runtime: { prebuilds, platforms: { darwin: { minimumVersion: declared } } }
      })
    )

    const plist = fs.readFileSync(path.join(app.path, 'Contents', 'Info.plist'), 'utf8')

    return plist.match(/<key>LSMinimumSystemVersion<\/key>\s*<string>(.+)<\/string>/)[1]
  }

  t.is(await minimumVersion('14.4'), '14.4', 'raises the default')
  t.is(await minimumVersion('12.0'), '13.0', 'never lowers the default')
})

test('the minimum version of a platform cannot be below that of its runtime', async (t) => {
  const out = await t.tmp()

  await t.exception(
    artifacts(
      build(path.join(fixtures, 'basic', 'app.js'), {
        out,
        base: path.join(fixtures, 'basic'),
        identifier,
        hosts: ['darwin-arm64'],
        runtime: { prebuilds, platforms: { darwin: { minimumVersion: '14.4' } } },
        darwin: { minimumVersion: '14.2' }
      })
    ),
    /Runtime requires `darwin.minimumVersion` of at least '14.4', got '14.2'/
  )

  t.alike(fs.readdirSync(out), [])
})

test('a package build only yields what it leaves behind', { skip: !isMac }, async (t) => {
  const out = await t.tmp()
  const result = []

  for await (const resource of build(path.join(fixtures, 'basic', 'app.js'), {
    out,
    base: path.join(fixtures, 'basic'),
    identifier,
    format: 'package',
    hosts: ['darwin-arm64']
  })) {
    result.push(resource)
  }

  t.alike(
    result.map((resource) => [resource.type, path.relative(out, resource.path)]),
    [['package', path.normalize('darwin/My App.pkg')]]
  )
})

test('signing a Windows package requires a subject', async (t) => {
  const out = await t.tmp()

  await t.exception(
    artifacts(
      build(path.join(fixtures, 'basic', 'app.js'), {
        out,
        base: path.join(fixtures, 'basic'),
        identifier,
        format: 'package',
        sign: true,
        hosts: ['win32-arm64']
      })
    ),
    /Option `win32.subject` is required to sign a package/
  )

  t.alike(fs.readdirSync(out), [])
})

// What a build made, leaving out what it wrote along the way.
async function artifacts(resources) {
  const result = []

  for await (const resource of resources) {
    if (resource.type !== 'file') result.push(resource)
  }

  return result
}

const frameworkPropertyList = `\
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>CFBundleExecutable</key>
  <string>Dependency</string>
  <key>CFBundleIdentifier</key>
  <string>com.example.Dependency</string>
  <key>CFBundlePackageType</key>
  <string>FMWK</string>
</dict>
</plist>
`
