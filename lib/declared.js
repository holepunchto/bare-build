// What a runtime declares for a platform, through the `platforms` it exports.
module.exports = function declared(runtime, platform) {
  const { platforms = {} } = runtime || {}

  return platforms[platform] || {}
}
