// How modules are read and typed, which `bare-pack` and `bare-link` both take.
module.exports = function modules(opts) {
  const { readModule, listPrefix, resolveModule, aliases } = opts

  return { readModule, listPrefix, resolveModule, aliases }
}
