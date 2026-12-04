const path = require('path')
const resolveOptions = require('./lib/options')
const packBundle = require('./lib/pack-bundle')
const modules = require('./lib/modules')
const groupHosts = require('./lib/group-hosts')
const typed = require('./lib/typed')

const apple = require('./lib/platform/apple/executable')

const platforms = {
  darwin: apple,
  ios: apple,
  android: require('./lib/platform/android/executable'),
  linux: require('./lib/platform/linux/executable'),
  win32: require('./lib/platform/windows/executable')
}

module.exports = async function* executable(entry, opts = {}) {
  if (opts.preflight) throw new Error('Option `preflight` is not supported for executables')

  if (opts.link && opts.link.length > 0) {
    throw new Error('Option `link` is not supported for executables')
  }

  opts = await resolveOptions({ ...opts, format: 'executable' })

  const { base, hosts, defer, transforms } = opts

  const groups = groupHosts(hosts, platforms)

  const bundle = packBundle(
    path.resolve(entry),
    { hosts, linked: false, defer, transforms, ...modules(opts) },
    base
  )
  bundle.catch(noop)

  for (const [platform, hosts] of groups) {
    yield* typed(platform(bundle, { ...opts, hosts }))
  }
}

function noop() {}
