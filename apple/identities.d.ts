/** An Apple code signing identity on this machine. */
interface Identity {
  /** The SHA-1 hash of the identity. */
  id: string
  /** The name of the identity, such as `Apple Development: Jane Doe (ABCDE12345)`. */
  name: string
}

interface IdentitiesOptions {
  /** The keychain to list the identities of. Defaults to the keychains that are searched. */
  keychain?: string
}

/**
 * List the Apple code signing identities on this machine. Resolves with an empty list on other
 * systems.
 */
declare function identities(opts?: IdentitiesOptions): Promise<Identity[]>

declare namespace identities {
  export { type IdentitiesOptions, type Identity }
}

export = identities
