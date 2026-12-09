import zxcvbn from "zxcvbn";

const MIN_PASSPHRASE_LENGTH = 12;

export const validateSocialPassphrase = (value: string) => {
  if (value.length < MIN_PASSPHRASE_LENGTH) {
    return `Passphrase must be at least ${MIN_PASSPHRASE_LENGTH} characters long`;
  }

  const result = zxcvbn(value);
  if (result.score < 4) {
    return result.feedback.suggestions.at(-1) ?? "Make the passphrase stronger";
  }

  return true;
};
