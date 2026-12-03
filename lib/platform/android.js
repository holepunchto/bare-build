const path = require('path')
const platformOptions = require('../platform-options')
const createAppBundle = require('./android/create-app-bundle')

module.exports = exports = async function* android(entries, bundle, preflight, opts = {}) {
  const { hosts = [], format = 'app', out = '.' } = opts

  opts = platformOptions.resolve(opts, 'android')

  yield {
    type: format,
    path: await createAppBundle(
      entries,
      bundle,
      preflight,
      hosts,
      path.resolve(out, 'android'),
      opts,
      format === 'app' ? 'apk' : 'aab'
    )
  }
}

exports.validate = function validate(opts) {
  opts = platformOptions.resolve(opts, 'android')

  if (opts.format !== 'package' || !opts.sign) return

  for (const option of ['keystore', 'keystoreKey', 'keystorePassword']) {
    if (opts[option]) continue

    throw new Error(`Option \`android.${option}\` is required to sign a package`)
  }
}
