const sign = require('../lib/platform/apple/sign')

module.exports = function signApple(resource, opts = {}) {
  return sign(resource, { ...opts, sign: true })
}
