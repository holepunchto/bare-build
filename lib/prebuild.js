const prebuilds = require('./prebuilds')

module.exports = function resolvePrebuild(host, type, runtime = { prebuilds }) {
  const result = runtime.prebuilds[host]()

  if (result.type !== type) {
    throw new Error(
      `Prebuild for '${host}' must be ${type === 'executable' ? 'an executable' : 'a shared library'}`
    )
  }

  return result
}
