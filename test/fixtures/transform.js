module.exports = function transform(bundle) {
  for (const key of bundle.keys()) {
    if (key.endsWith('/app.js')) bundle.write(key, bundle.read(key) + "\nconsole.log('third')")
  }

  return bundle
}
