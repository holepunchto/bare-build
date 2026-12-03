const path = require('path')
const createExecutable = require('./create-executable')
const groupOS = require('./group-os')

module.exports = async function* apple(bundle, opts = {}) {
  const { out = '.' } = opts

  for (const [os, group] of groupOS(opts)) {
    yield {
      type: 'executable',
      path: yield* createExecutable(bundle, group.hosts, path.resolve(out, os), group.opts)
    }
  }
}
