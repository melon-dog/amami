import { type KeyringListAction } from "./keyringActions";

export type KeyringActionCopy = {
  title: string;
  subtitle: string;
  confirmLabel: string;
  testId: string;
  requiresBackup: boolean;
  tone: "primary" | "warning";
};

export const getKeyringActionCopy = (
  pendingAction: KeyringListAction | undefined
): KeyringActionCopy | undefined => {
  if (!pendingAction) {
    return undefined;
  }
  switch (pendingAction.type) {
    case "add":
      return {
        title: `Add a ${pendingAction.scheme} key?`,
        subtitle:
          "The key is generated locally and added to your account's keyring. You can sign with it or make it the default key later.",
        confirmLabel: "Add key",
        testId: "add-keyring-key-confirmation",
        requiresBackup: true,
        tone: "primary",
      };
    case "remove":
      return {
        title: `Remove the ${pendingAction.keyName} key?`,
        subtitle:
          "It will be removed from your keyring and can no longer sign operations.",
        confirmLabel: "Remove key",
        testId: "remove-keyring-key-confirmation",
        requiresBackup: false,
        tone: "warning",
      };
    case "setDefault":
      return {
        title: `Make ${pendingAction.keyName} the default signing key?`,
        subtitle:
          "Future operations will be signed with it by default. Your other keys stay in the keyring.",
        confirmLabel: "Set as default",
        testId: "set-default-keyring-key-confirmation",
        requiresBackup: false,
        tone: "primary",
      };
    case "rotateRescue":
      return {
        title: "Replace the rescue key?",
        subtitle:
          "Your other keys stay unchanged. The rescue key is only used to recover funds if a signing scheme is deprecated.",
        confirmLabel: "Rotate rescue key",
        testId: "rotate-rescue-key-confirmation",
        requiresBackup: true,
        tone: "warning",
      };
  }
};
