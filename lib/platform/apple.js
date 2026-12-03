const path = require('path')
const fs = require('../fs')
const drain = require('../drain')
const createApp = require('./apple/create-app')
const createPackage = require('./apple/create-package')
const createPackageComponent = require('./apple/create-package-component')
const groupOS = require('./apple/group-os')

module.exports = exports = async function* apple(entries, bundle, preflight, opts = {}) {
  const { format = 'app', out = '.' } = opts

  const temp = []

  try {
    for (const [os, group] of groupOS(opts)) {
      const { hosts, opts: platformOpts } = group

      const dir = path.resolve(out, os)

      if (format === 'app') {
        yield {
          type: 'app',
          path: yield* createApp(entries, bundle, preflight, hosts, dir, platformOpts)
        }

        continue
      }

      const staging = await fs.tempDir()

      temp.push(staging)

      const root = path.join(staging, 'root')

      await drain(
        createApp(entries, bundle, preflight, hosts, path.join(root, 'Applications'), platformOpts)
      )

      const component = await drain(createPackageComponent(root, platformOpts))

      yield {
        type: 'package',
        path: yield* createPackage(root, component, dir, platformOpts)
      }
    }
  } finally {
    for (const dir of temp) await fs.rm(dir)
  }
}

exports.validate = function validate(opts) {
  if (opts.format !== 'package') return

  for (const { platform, opts: platformOpts } of groupOS(opts).values()) {
    if (platformOpts.sign && !platformOpts.installerIdentity) {
      throw new Error(`Option \`${platform}.installerIdentity\` is required to sign a package`)
    }
  }
}
