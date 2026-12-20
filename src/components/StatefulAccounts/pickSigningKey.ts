import { MissingKeyringSecretError } from "@amami/state";
import { CustomError } from "@amami/utils";

export const NO_LOCAL_KEYRING_SECRET_ERROR =
  "No keyring key has a stored secret on this device. Restore one from a backup.";

/**
 * Returns the first candidate whose secret can be read locally. Missing
 * secrets are skipped so another keyring key can sign the operation; any other
 * error (wrong password, corrupt data) is propagated.
 */
export const pickSigningKey = async <T>(
  candidates: T[],
  getSecret: (candidate: T) => Promise<string>
): Promise<{ candidate: T; secret: string }> => {
  for (const candidate of candidates) {
    try {
      return { candidate, secret: await getSecret(candidate) };
    } catch (error) {
      if (!(error instanceof MissingKeyringSecretError)) {
        throw error;
      }
    }
  }
  throw new CustomError(NO_LOCAL_KEYRING_SECRET_ERROR);
};
