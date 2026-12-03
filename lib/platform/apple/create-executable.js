const path = require('path')
const { MachO } = require('bare-lief')
const fs = require('../../fs')
const resolvePrebuild = require('../../prebuild')
const signAddons = require('../../sign-addons')
const toSlug = require('../../to-slug')
const sign = require('./sign')

module.exports = async function* createExecutable(bundle, hosts, out, opts = {}) {
  bundle = await bundle

  const { name, runtime } = opts

  await fs.makeDir(out)

  bundle = await signAddons(bundle, hosts, sign, opts)

  const binaries = []

  for (const host of hosts) {
    const { path: input } = resolvePrebuild(host, 'executable', runtime)

    binaries.push(MachO.FatBinary.parse(await fs.readFile(input)))
  }

  const fat = MachO.FatBinary.merge(binaries)

  const section = new MachO.Section('__bundle', bundle.toBuffer())

  const segment = new MachO.SegmentCommand('__BARE')

  segment.maxProtection = segment.initialProtection = MachO.SegmentCommand.VM_PROTECTIONS.READ

  segment.addSection(section)

  for (const binary of fat) binary.addSegmentCommand(segment)

  const executable = path.join(out, toSlug(name))
  fat.toDisk(executable)
  await fs.chmod(executable, 0o755)
  await sign(executable, opts)
  return executable
}
