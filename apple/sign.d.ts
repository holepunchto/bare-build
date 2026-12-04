import { DarwinOptions } from '..'

/** The signing options of `darwin` and `ios`, under the same names. */
type SignOptions = Pick<
  DarwinOptions,
  'applicationIdentity' | 'provisioningProfile' | 'keychain' | 'entitlements' | 'hardenedRuntime'
>

/**
 * Sign the app, executable or other code at `resource` with `codesign`, as a build does when
 * `sign` is set. Without `entitlements`, they are taken from `provisioningProfile` if given. macOS
 * only.
 */
declare function sign(resource: string, opts?: SignOptions): Promise<void>

declare namespace sign {
  export { type SignOptions }
}

export = sign
