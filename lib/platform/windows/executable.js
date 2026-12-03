const path = require('path')
const platformOptions = require('../../platform-options')
const createExecutable = require('./create-executable')

module.exports = async function* windows(bundle, opts = {}) {
  const { hosts = [], out = '.' } = opts

  for (const host of hosts) {
    yield {
      type: 'executable',
      path: yield* createExecutable(
        bundle,
        host,
        path.resolve(out, host),
        platformOptions.resolve(opts, 'win32')
      )
    }
  }
}
