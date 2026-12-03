// What the platforms write along the way is yielded as plain paths, and what
// they build as typed resources.
module.exports = async function* typed(resources) {
  for await (const resource of resources) {
    yield typeof resource === 'string' ? { type: 'file', path: resource } : resource
  }
}
