const sign = require('../lib/platform/windows/sign')

module.exports = function signWindows(resource, opts = {}) {
  return sign(resource, { ...opts, sign: true })
}
