const path = require('path')
const { Version } = require('bare-semver')
const executable = require('./executable')
const resolveOptions = require('./lib/options')
const packBundle = require('./lib/pack-bundle')
const modules = require('./lib/modules')
const groupHosts = require('./lib/group-hosts')
const typed = require('./lib/typed')
const platformOptions = require('./lib/platform-options')

const apple = require('./lib/platform/apple')

const platforms = {
  darwin: apple,
  ios: apple,
  android: require('./lib/platform/android'),
  linux: require('./lib/platform/linux'),
  win32: require('./lib/platform/windows')
}

module.exports = exports = async function* build(entry, opts = {}) {
  const { format = 'app' } = opts

  if (format === 'executable') {
    yield* executable(entry, opts)

    return
  }

  if (format !== 'app' && format !== 'package') throw new Error(`Unknown format '${format}'`)

  opts = await resolveOptions(opts)

  const { base, hosts, defer, link = [], transforms } = opts

  for (const platform of new Set(hosts.map(platformOptions.toPlatform))) {
    if (platformOptions.resolve(opts, platform).identifier) continue

    throw new Error(`Option \`identifier\` or \`${platform}.identifier\` is required`)
  }

  try {
    Version.parse(opts.version)
  } catch {
    throw new Error(`Option \`version\` must be a semantic version, got '${opts.version}'`)
  }

  let { preflight = null } = opts

  const groups = groupHosts(hosts, platforms)

  for (const [platform, hosts] of groups) {
    if (platform.validate) platform.validate({ ...opts, format, hosts })
  }

  const entries = [entry, preflight, ...link].filter(Boolean).map((entry) => path.resolve(entry))

  // Linking only needs the entry points, so it doesn't wait for packing.
  entry = packBundle(entry, { hosts, linked: true, defer, transforms, ...modules(opts) }, base)
  entry.catch(noop)

  if (preflight) {
    preflight = packBundle(
      preflight,
      { hosts, linked: true, defer, transforms, ...modules(opts) },
      base
    )
    preflight.catch(noop)
  }

  for (const [platform, hosts] of groups) {
    yield* typed(platform(entries, entry, preflight, { ...opts, hosts }))
  }
}

function noop() {}
