const path = require('path')
const fs = require('../../fs')
const escapeXML = require('../../escape-xml')
const run = require('../../run')

module.exports = async function* createPackage(root, component, out, opts = {}) {
  const { name, sign = false, installerIdentity, keychain } = opts

  await fs.makeDir(out)

  const cwd = path.resolve(root, '..')

  const distribution = path.join(cwd, 'distribution.xml')

  await fs.writeFile(distribution, createDistribution(escapeXML({ name, component })))

  const pkg = path.resolve(out, `${name}.pkg`)

  const args = ['--distribution', 'distribution.xml', '--package-path', '.']

  if (sign) {
    args.push('--timestamp', '--sign', installerIdentity)

    if (keychain) args.push('--keychain', keychain)
  }

  args.push(pkg)

  await run('productbuild', args, { cwd })

  return pkg
}

function createDistribution({ name, component }) {
  return `\
<installer-gui-script minSpecVersion="1">
  <title>${name}</title>
  <pkg-ref id="app">${component}</pkg-ref>
  <choices-outline>
    <line choice="app"/>
  </choices-outline>
  <choice id="app" title="${name}">
    <pkg-ref id="app"/>
  </choice>
</installer-gui-script>
`
}
