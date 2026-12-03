const path = require('path')
const fs = require('../fs')
const drain = require('../drain')
const platformOptions = require('../platform-options')
const createMSIX = require('./windows/create-msix')
const createMSIXContentDirectory = require('./windows/create-msix-content-directory')

module.exports = exports = async function* windows(entries, bundle, preflight, opts = {}) {
  const { hosts = [], format = 'app', out = '.' } = opts

  opts = platformOptions.resolve(opts, 'win32')

  const temp = []

  try {
    for (const host of hosts) {
      const dir = path.resolve(out, host)

      if (format === 'app') {
        yield {
          type: 'app',
          path: yield* createMSIXContentDirectory(entries, bundle, preflight, host, dir, opts)
        }

        continue
      }

      const staging = await fs.tempDir()

      temp.push(staging)

      const contentDirectory = await drain(
        createMSIXContentDirectory(entries, bundle, preflight, host, staging, opts)
      )

      yield { type: 'package', path: yield* createMSIX(contentDirectory, dir, opts) }
    }
  } finally {
    for (const dir of temp) await fs.rm(dir)
  }
}

exports.validate = function validate(opts) {
  opts = platformOptions.resolve(opts, 'win32')

  // The publisher of a package must match the subject of its certificate.
  if (opts.format === 'package' && opts.sign && !opts.subject) {
    throw new Error('Option `win32.subject` is required to sign a package')
  }
}
