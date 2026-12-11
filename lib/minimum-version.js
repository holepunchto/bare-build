const versions = require('./versions')
const declared = require('./declared')

// The minimum version to build for: the one given, or else the higher of the
// default and the minimum that the runtime declares.
module.exports = function minimumVersion(opts, platform, fallback) {
  if (opts.minimumVersion !== undefined) return opts.minimumVersion

  const { minimumVersion = fallback } = declared(opts.runtime, platform)

  return versions.compare(minimumVersion, fallback) > 0 ? minimumVersion : fallback
}
