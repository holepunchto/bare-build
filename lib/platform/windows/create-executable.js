const path = require('path')
const { PE } = require('bare-lief')
const fs = require('../../fs')
const resolvePrebuild = require('../../prebuild')
const signAddons = require('../../sign-addons')
const toSlug = require('../../to-slug')
const sign = require('./sign')

module.exports = async function* createExecutable(bundle, host, out, opts = {}) {
  bundle = await bundle

  const { name, runtime } = opts

  await fs.makeDir(out)

  bundle = await signAddons(bundle, [host], sign, opts)

  const { path: prebuild } = resolvePrebuild(host, 'executable', runtime)

  const binary = PE.Binary.parse(await fs.readFile(prebuild))

  binary.optionalHeader.subsystem = PE.OptionalHeader.SUBSYSTEM.WINDOWS_CUI

  const section = new PE.Section('.bare')

  section.characteristics =
    PE.Section.CHARACTERISTICS.MEM_READ | PE.Section.CHARACTERISTICS.CNT_INITIALIZED_DATA
  section.content = bundle.toBuffer()

  binary.addSection(section)

  const executable = path.join(out, toSlug(name) + '.exe')
  binary.toDisk(executable)
  await sign(executable, opts)
  return executable
}
