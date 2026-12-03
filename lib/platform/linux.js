const path = require('path')
const fs = require('../fs')
const drain = require('../drain')
const platformOptions = require('../platform-options')
const createAppDir = require('./linux/create-app-dir')
const createAppImage = require('./linux/create-app-image')

module.exports = async function* linux(entries, bundle, preflight, opts = {}) {
  const { hosts = [], format = 'app', out = '.' } = opts

  opts = platformOptions.resolve(opts, 'linux')

  const temp = []

  try {
    for (const host of hosts) {
      const dir = path.resolve(out, host)

      if (format === 'app') {
        yield {
          type: 'app',
          path: yield* createAppDir(entries, bundle, preflight, host, dir, opts)
        }

        continue
      }

      const staging = await fs.tempDir()

      temp.push(staging)

      const appDir = await drain(createAppDir(entries, bundle, preflight, host, staging, opts))

      yield { type: 'package', path: yield* createAppImage(appDir, dir, opts) }
    }
  } finally {
    for (const dir of temp) await fs.rm(dir)
  }
}
