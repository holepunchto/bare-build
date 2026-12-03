const path = require('path')
const platformOptions = require('../../platform-options')
const createExecutable = require('../linux/create-executable')

module.exports = async function* android(bundle, opts = {}) {
  const { hosts = [], out = '.' } = opts

  for (const host of hosts) {
    yield {
      type: 'executable',
      path: yield* createExecutable(
        bundle,
        host,
        path.resolve(out, host),
        platformOptions.resolve(opts, 'android')
      )
    }
  }
}
