const { toPlatform } = require('./platform-options')

// Groups the hosts by the module that builds for them, as one module can build
// for several platforms.
module.exports = function groupHosts(hosts, modules) {
  const groups = new Map()

  for (const host of hosts) {
    const module = modules[toPlatform(host)]

    let group = groups.get(module)

    if (group === undefined) {
      group = []
      groups.set(module, group)
    }

    group.push(host)
  }

  return groups
}
