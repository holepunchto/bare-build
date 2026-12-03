const path = require('path')
const Bundle = require('bare-bundle')
const fs = require('./fs')

// Signs the addons that `hosts` load in a copy of `bundle`, as the bundle also
// goes into the executables of other hosts, whose addons `sign` can't sign.
module.exports = async function signAddons(bundle, hosts, sign, opts) {
  bundle = Bundle.from(bundle.toBuffer())

  const temp = await fs.tempDir()

  try {
    for (const addon of bundle.addons) {
      if (!hosts.some((host) => addon.includes(`/prebuilds/${host}/`))) continue

      const target = path.join(temp, addon)
      await fs.makeDir(path.dirname(target))
      await fs.writeFile(target, bundle.read(addon))
      await sign(target, opts)

      bundle.write(addon, await fs.readFile(target))
    }
  } finally {
    await fs.rm(temp)
  }

  return bundle
}
