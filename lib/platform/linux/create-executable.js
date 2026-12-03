const path = require('path')
const { ELF } = require('bare-lief')
const fs = require('../../fs')
const resolvePrebuild = require('../../prebuild')
const toSlug = require('../../to-slug')

module.exports = async function* createExecutable(bundle, host, out, opts = {}) {
  bundle = await bundle

  const { name, runtime } = opts

  await fs.makeDir(out)

  const { path: prebuild } = resolvePrebuild(host, 'executable', runtime)

  const binary = ELF.Binary.parse(await fs.readFile(prebuild))

  let segment = new ELF.Segment()

  segment.type = ELF.Segment.TYPE.LOAD
  segment.flags = ELF.Segment.FLAGS.R
  segment.content = bundle.toBuffer()

  segment = binary.addSegment(segment)

  const sectionIndex = binary.getSectionIndex('.dynsym')

  const begin = binary.getDynamicSymbol('__bare_bundle_begin')

  begin.value = segment.virtualAddress
  begin.sectionIndex = sectionIndex

  const end = binary.getDynamicSymbol('__bare_bundle_end')

  end.value = segment.virtualAddress + segment.virtualSize
  end.sectionIndex = sectionIndex

  const executable = path.join(out, toSlug(name))
  binary.toDisk(executable)
  await fs.chmod(executable, 0o755)
  return executable
}
