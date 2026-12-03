const link = require('bare-link')

// What is linked is part of what the build writes, so only its paths are kept.
module.exports = async function* linkAddons(entries, opts) {
  for await (const resource of link(entries, opts)) yield resource.path
}
