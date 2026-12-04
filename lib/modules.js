// How modules are read, which `bare-pack` and `bare-link` both take.
module.exports = function modules(opts) {
  const { readModule, listPrefix, resolveModule } = opts

  return { readModule, listPrefix, resolveModule }
}
