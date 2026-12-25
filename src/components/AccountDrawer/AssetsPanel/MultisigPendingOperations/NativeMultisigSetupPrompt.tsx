import { type NativeMultisigAccount } from "@amami/core";
import { Button, useDynamicModalActions } from "@amami/components";

import { NativeMultisigSetupWizardModal } from "../../../SendFlow/Multisig/Wizard/NativeMultisigSetupWizardModal";
import {
  getNativeMultisigSetupStatus,
  getNativeMultisigSetupStatusDescription,
  getNativeMultisigSetupStatusLabel,
} from "../../../SendFlow/Multisig/Wizard/nativeMultisigSetup";

export const NativeMultisigSetupPrompt = ({
  account,
}: {
  account: NativeMultisigAccount;
}) => {
  const { openWith } = useDynamicModalActions();
  const status = getNativeMultisigSetupStatus(account);

  if (!status) {
    return null;
  }

  const title =
    status === "waiting-final-proof"
      ? "Waiting for final proof"
      : status === "incomplete-proof"
        ? "Complete multisig proof"
        : status === "finish-setup"
          ? "Finish multisig setup"
          : "Complete multisig setup";

  const description = getNativeMultisigSetupStatusDescription(status);

  return (
    <div className="mbe-4 rounded-lg p-3.5">
      <div className="mbe-2 flex items-center justify-between gap-2">
        <h2 className="text-sm font-semibold">{title}</h2>
        <span
          className="
            rounded-md bg-warning/15 px-2 py-0.5 text-xs text-warning-light
          "
          data-testid="native-multisig-prompt-status"
        >
          {getNativeMultisigSetupStatusLabel(status)}
        </span>
      </div>
      <p className="mbs-1 text-sm text-text-muted">{description}</p>
      <Button
        className="mbs-3 inline-full"
        data-testid="continue-native-multisig-setup-button"
        onClick={() =>
          openWith(
            <NativeMultisigSetupWizardModal initialAccount={account} />,
            { size: "md" }
          )
        }
        size="md"
        type="button"
      >
        Continue setup
      </Button>
    </div>
  );
};
