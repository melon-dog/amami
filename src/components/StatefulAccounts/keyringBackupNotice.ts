export const KEYRING_BACKUP_NOTICE =
  "Download a new Amami backup after this operation to include the updated keyring and keys.";

export const withKeyringBackupNotice = (message: string) =>
  `${message} ${KEYRING_BACKUP_NOTICE}`;
