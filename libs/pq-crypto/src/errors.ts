export const UNSUPPORTED_SCHEME_ERROR = "Unsupported post-quantum signature scheme:";
export const INVALID_RESCUE_KEY_EXPORT_ERROR = "Invalid rescue key export file.";
export const MISSING_LENGTH_ERROR = "Signature scheme does not expose required length:";
export const INVALID_LENGTH_ERROR = "Invalid post-quantum key material length:";
export const CODEC_UNSUPPORTED_SCHEME_ERROR = "No Tezos key codec for signature scheme:";
export const INVALID_SLH_DSA_SEED_ERROR = "SLH-DSA-SHA2-128s seed must be at least 32 bytes long.";

export const KEY_STATE_LIMIT_ERROR = "Post-quantum key state slot limit reached:";

export const KEYRING_FULL_ERROR = "A keyring can hold at most 10 keys.";
export const INVALID_KEYRING_NAME_ERROR =
  "Invalid keyring key name: expected 1 to 31 characters from [a-zA-Z0-9_-].";
export const DUPLICATE_KEYRING_NAME_ERROR = "The keyring already contains a key with this name.";
export const MISSING_DEFAULT_KEY_ERROR = 'A keyring must contain a key named "default".';
export const MISSING_RESCUE_KEY_ERROR = 'A keyring must contain a key named "rescue_key".';
export const INVALID_RESCUE_KEY_SCHEME_ERROR =
  'The key named "rescue_key" must be an slh-dsa-sha2-128s key.';
export const INVALID_KEYRING_SCHEME_ERROR = "Unsupported keyring key scheme:";
