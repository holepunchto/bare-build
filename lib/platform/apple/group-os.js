const platformOptions = require('../../platform-options')

// Groups the hosts by the operating system that one executable is built for,
// along with the platform and options that apply to it.
module.exports = function groupOS(opts) {
  const groups = new Map()

  for (const host of opts.hosts) {
    const os = toOS(host)

    let group = groups.get(os)

    if (group === undefined) {
      const platform = os === 'darwin' ? 'darwin' : 'ios'

      group = { platform, hosts: [], opts: platformOptions.resolve(opts, platform) }

      // An iPhone or iPad only runs signed code.
      if (os === 'ios' && group.opts.sign === undefined) group.opts.sign = true

      groups.set(os, group)
    }

    group.hosts.push(host)
  }

  return groups
}

function toOS(host) {
  switch (host) {
    case 'darwin-arm64':
    case 'darwin-x64':
      return 'darwin'
    case 'ios-arm64':
      return 'ios'
    case 'ios-arm64-simulator':
    case 'ios-x64-simulator':
      return 'ios-simulator'
    default:
      throw new Error(`Unknown host '${host}'`)
  }
}
