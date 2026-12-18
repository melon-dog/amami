import { type Keyring } from "@amami/pq-crypto";

import { type KeyringListAction } from "./keyringActions";

export const getKeyringActionCopy = (
  pendingAction: KeyringListAction | undefined,
  keyring: Keyring
) => {
  if (!pendingAction) {
    return undefined;
  }
  const defaultEntry = keyring.keys.find(key => key.name === "default");
  switch (pendingAction.type) {
    case "add":
      return {
        title: `Add a new ${pendingAction.scheme} key using add_key?`,
        confirmLabel: "Add key",
        testId: "add-keyring-key-confirmation",
        requiresBackup: true,
      };
    case "remove":
      return {
        title: `Remove key ${pendingAction.keyName} from the on-chain keyring?`,
        confirmLabel: "Remove key",
        testId: "remove-keyring-key-confirmation",
        requiresBackup: false,
      };
    case "setDefault":
      return {
        title: `Make ${pendingAction.keyName} the default key using set_keys? The previous default key will be kept as ${defaultEntry?.scheme ?? "its scheme"}.`,
        confirmLabel: "Set as default",
        testId: "set-default-keyring-key-confirmation",
        requiresBackup: false,
      };
    case "rotateRescue":
      return {
        title:
          "Replace the rescue key using set_keys (provable with all keyring keys)?",
        confirmLabel: "Rotate rescue key",
        testId: "rotate-rescue-key-confirmation",
        requiresBackup: true,
      };
  }
};
