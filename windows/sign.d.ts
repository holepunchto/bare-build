import { Win32Options } from '..'

/** The signing options of `win32`, under the same names. */
type SignOptions = Pick<Win32Options, 'subjectName' | 'thumbprint'>

/**
 * Sign the app, executable or package at `resource` with `signtool`, as a build does when `sign`
 * is set. Without `subjectName` or `thumbprint`, the best certificate is picked. Windows only.
 */
declare function sign(resource: string, opts?: SignOptions): Promise<void>

declare namespace sign {
  export { type SignOptions }
}

export = sign
