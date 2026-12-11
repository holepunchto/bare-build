const path = require('path')
const { pathToFileURL, fileURLToPath } = require('url')
const resolve = require('bare-module-resolve')
const host = require('#host')
const fs = require('./fs')
const platformOptions = require('./platform-options')
const declared = require('./declared')
const versions = require('./versions')

module.exports = async function resolveOptions(opts = {}) {
  const { base = '.', hosts = [host], format = 'app' } = opts

  let pkg
  try {
    pkg = require(path.resolve(base, 'package.json'))
  } catch {
    pkg = {}
  }

  opts = {
    ...opts,
    base,
    hosts,
    name: opts.name || pkg.productName || pkg.name || 'App',
    version: opts.version || pkg.version || '1.0.0',
    description: opts.description || pkg.description || '',
    author: opts.author || authorName(pkg.author) || ''
  }

  const parentURL = pathToFileURL(base + '/')

  // Runtimes named by a specifier, by the module they resolve to.
  const specifiers = new Map()

  const requireRuntime = async (runtime) => {
    if (typeof runtime !== 'string') return runtime

    const resolved = await requireRelativeTo(runtime, parentURL)

    specifiers.set(resolved, runtime)

    return resolved
  }

  if (opts.runtime) opts.runtime = await requireRuntime(opts.runtime)

  for (const platform of new Set(hosts.map(platformOptions.toPlatform))) {
    if (opts[platform] && opts[platform].runtime) {
      opts[platform] = { ...opts[platform], runtime: await requireRuntime(opts[platform].runtime) }
    }
  }

  for (const host of hosts) {
    const platform = platformOptions.toPlatform(host)

    const { runtime } = platformOptions.resolve(opts, platform)

    if (!runtime) continue

    const { prebuilds = {} } = runtime

    const name = specifiers.has(runtime) ? `Runtime '${specifiers.get(runtime)}'` : 'Runtime'

    if (typeof prebuilds[host] !== 'function') {
      throw new Error(`${name} has no prebuild for '${host}'`)
    }

    const { dependencies = [] } = prebuilds[host]()

    if (dependencies.length > 0 && !shipsDependencies(platform, format)) {
      throw new Error(
        `${name} has dependencies for '${host}' that the \`${format}\` format can't ship`
      )
    }
  }

  for (const platform of new Set(hosts.map(platformOptions.toPlatform))) {
    const { runtime, minimumVersion } = platformOptions.resolve(opts, platform)

    const { minimumVersion: required } = declared(runtime, platform)

    if (minimumVersion === undefined || required === undefined) continue

    if (versions.compare(minimumVersion, required) < 0) {
      const name = specifiers.has(runtime) ? `Runtime '${specifiers.get(runtime)}'` : 'Runtime'

      throw new Error(
        `${name} requires \`${platform}.minimumVersion\` of at least '${required}', got '${minimumVersion}'`
      )
    }
  }

  if (opts.transforms) {
    opts.transforms = await Promise.all(
      opts.transforms.map((transform) =>
        typeof transform === 'string' ? requireTransform(transform, parentURL) : transform
      )
    )
  }

  return opts
}

// Only Android and Windows apps and packages have a place for the files that a
// prebuild depends on.
function shipsDependencies(platform, format) {
  return format !== 'executable' && (platform === 'android' || platform === 'win32')
}

// https://docs.npmjs.com/cli/configuring-npm/package-json#people-fields-author-contributors
function authorName(author) {
  if (typeof author === 'object' && author !== null) return author.name

  // A string can also give an email address and a URL after the name, as in
  // `Jane Doe <jane@example.com> (https://example.com)`.
  if (typeof author === 'string') return author.replace(/[<(].*$/s, '').trim()
}

async function requireTransform(specifier, parentURL) {
  let transform = await requireRelativeTo(specifier, parentURL)

  if (typeof transform !== 'function') transform = transform.default

  if (typeof transform !== 'function') {
    throw new TypeError(`Transform '${specifier}' must export a function`)
  }

  return transform
}

async function requireRelativeTo(specifier, parentURL) {
  for await (const candidate of resolve(specifier, parentURL, readPackage)) {
    if (await fs.isFile(candidate)) {
      return require(fileURLToPath(candidate))
    }
  }

  throw new Error(`Cannot find module '${specifier}' imported from '${parentURL.href}'`)
}

async function readPackage(url) {
  try {
    return JSON.parse(await fs.readFile(url))
  } catch {
    return null
  }
}
