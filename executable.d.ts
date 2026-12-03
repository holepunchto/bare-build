import build = require('.')

/**
 * Build standalone executables only, equivalent to `build(entry, { format: 'executable' })`,
 * yielding the files written along the way and an `executable` for each executable built.
 */
declare function executable(
  entry: string,
  opts?: build.ExecutableOptions
): AsyncGenerator<build.Resource, void, void>

export = executable
