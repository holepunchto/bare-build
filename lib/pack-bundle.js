const { pathToFileURL } = require('url')
const traverse = require('bare-module-traverse')
const id = require('bare-bundle-id')
const pack = require('bare-pack')
const fs = require('bare-pack/fs')

module.exports = async function packBundle(entry, opts, base) {
  const {
    transforms = [],
    readModule = fs.readModule,
    listPrefix = fs.listPrefix,
    resolveModule = fs.resolveModule,
    ...rest
  } = opts

  let bundle = await pack(
    pathToFileURL(entry),
    { ...rest, resolve: traverse.resolve.bare, base: pathToFileURL(base + '/') },
    readModule,
    listPrefix,
    resolveModule
  )

  for (const transform of transforms) {
    bundle = await transform(bundle, { hosts: opts.hosts })
  }

  bundle.id = id(bundle).toString('hex')

  return bundle
}
