const path = require('path')
const run = require('../../run')

module.exports = async function* createPackageComponent(root, opts = {}) {
  const { name, version, identifier, sign = false, installerIdentity, keychain } = opts

  const cwd = path.resolve(root, '..')

  const component = path.join(cwd, name + '.pkg')

  const args = [
    '--root',
    'root',
    '--identifier',
    identifier,
    '--version',
    version,
    '--install-location',
    '/'
  ]

  if (sign) {
    args.push('--timestamp', '--sign', installerIdentity)

    if (keychain) args.push('--keychain', keychain)
  }

  args.push(component)

  await run('pkgbuild', args, { cwd })

  yield component

  return component
}
