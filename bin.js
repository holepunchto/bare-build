#!/usr/bin/env node
const process = require('process')
const path = require('path')
const { command, arg, flag, summary } = require('paparam')
const pkg = require('./package')
const build = require('.')
const { overridable, platforms } = require('./lib/platform-options')

const options = [
  ['name', flag('--name|-n <name>', 'The application name')],
  ['version', flag('--app-version <version>', 'The application version')],
  ['author', flag('--author <name>', 'The name of the application author')],
  ['description', flag('--description <text>', 'The description of the application')],
  ['base', flag('--base <path>', 'The base path of the application (default: .)')],
  ['hosts', flag('--host <host>', 'The host to target (default: the current host)').multiple()],
  ['out', flag('--out|-o <dir>', 'The output directory')],
  ['preflight', flag('--preflight <path>', 'The preflight entry point of the app')],
  ['defer', flag('--defer <specifier>', 'A module specifier to defer resolution of').multiple()],
  ['link', flag('--link <path>', 'A module whose addons to link without bundling it').multiple()],
  ['transforms', flag('--transform <specifier>', 'A module to pass the bundle through').multiple()],
  ['format', flag('--format <format>', 'What to build: app, package or executable (default: app)')],
  ...overridable.map(([option, spec, description]) => [option, flag(spec, description)])
]

const platformOptions = Object.entries(platforms).map(([platform, list]) => [
  platform,
  list.map(([option, spec, description, multiple]) => {
    // Short flags are only for the top-level options.
    const f = flag(spec.replace('--', `--${platform}-`).replace(/\|-\w+/, ''), description)

    return [option, multiple ? f.multiple() : f]
  })
])

const cmd = command(
  pkg.name,
  summary(pkg.description),
  arg('<entry>', 'The entry point of the app'),
  flag('--version|-v', 'Print the current version'),
  flag('--config <path>', 'Read configuration options from a module'),
  ...options.map(([, f]) => f),
  ...platformOptions.flatMap(([, list]) => list.map(([, f]) => f)),
  async (cmd) => {
    const { entry } = cmd.args

    if (cmd.flags.version) return console.log(`v${pkg.version}`)

    let config = {}

    if (cmd.flags.config) {
      const file = path.resolve(cmd.flags.config)

      config = require(file)

      if ('default' in config) config = config.default

      config = resolvePaths(config, path.dirname(file))
    }

    const opts = { ...config, ...given(cmd, options) }

    for (const [platform, list] of platformOptions) {
      const flags = given(cmd, list)

      if (config[platform] || Object.keys(flags).length > 0) {
        opts[platform] = { ...config[platform], ...flags }
      }
    }

    try {
      for await (const _ of build(entry, opts)) {
        //
      }
    } catch (err) {
      if (err) console.error(err)
      process.exitCode = 1
    }
  }
)

// Paths in a configuration module are relative to the module itself, rather
// than to the directory the command runs in.
function resolvePaths(config, dir) {
  const result = { ...config }

  const resolve = (value) => (typeof value === 'string' ? path.resolve(dir, value) : value)

  for (const [option, f] of options) {
    if (isPath(f) && result[option] !== undefined) {
      result[option] = Array.isArray(result[option])
        ? result[option].map(resolve)
        : resolve(result[option])
    }
  }

  for (const [platform, list] of platformOptions) {
    if (!result[platform]) continue

    result[platform] = { ...result[platform] }

    for (const [option, f] of list) {
      if (isPath(f) && result[platform][option] !== undefined) {
        result[platform][option] = resolve(result[platform][option])
      }
    }
  }

  return result
}

function isPath(f) {
  return /<(path|dir)>/.test(f.help)
}

// Only the flags that were passed, so that the rest leave the configuration
// alone.
function given(cmd, list) {
  const result = {}

  for (const [option, f] of list) {
    if (f.name in cmd.indices.flags) result[option] = cmd.flags[f.name]
  }

  return result
}

cmd.parse()
