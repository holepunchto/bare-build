const os = require('os')
const run = require('../../run')

module.exports = async function identities(opts = {}) {
  const { keychain } = opts

  if (os.platform() !== 'darwin') return []

  const args = ['find-identity', '-v', '-p', 'codesigning']

  if (keychain) args.push(keychain)

  const output = await run('security', args)

  const result = []

  for (const [, id, name] of output.matchAll(/^\s*\d+\) ([0-9A-F]{40}) "(.+)"$/gm)) {
    result.push({ id, name })
  }

  return result
}
