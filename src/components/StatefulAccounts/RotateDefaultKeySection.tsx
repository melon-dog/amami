import { Button } from "@amami/components";
import { type ImplicitAccount } from "@amami/core";
import { type Keyring } from "@amami/pq-crypto";
import { useAsyncActionHandler } from "@amami/state";
import { useState } from "react";

import { useToast } from "../../hooks/useToast";
import { KeyringPasswordConfirmation } from "./KeyringPasswordConfirmation";
import { useRotateDefaultKey } from "./useRotateDefaultKey";

export const RotateDefaultKeySection = ({
  account,
  keyring,
  onRotated,
}: {
  account: ImplicitAccount;
  keyring: Keyring;
  onRotated: (keyring: Keyring) => void;
}) => {
  const rotateDefaultKey = useRotateDefaultKey();
  const { isLoading, handleAsyncAction } = useAsyncActionHandler();
  const toast = useToast();
  const [isConfirming, setIsConfirming] = useState(false);
  const defaultEntry = keyring.keys.find(key => key.name === "default");

  if (
    !defaultEntry ||
    defaultEntry.scheme === "slh-dsa-sha2-128s" ||
    account.type === "ledger"
  ) {
    return null;
  }

  const onConfirm = (password: string) =>
    handleAsyncAction(async () => {
      const updated = await rotateDefaultKey({ account, keyring, password });
      onRotated(updated);
      setIsConfirming(false);
      toast({
        description: "Default key rotated to SLH-DSA-SHA2-128s.",
        status: "success",
      });
    });

  return (
    <div className="flex flex-col gap-3">
      <div className="flex justify-end">
        <Button
          data-testid="rotate-default-key"
          onClick={() => setIsConfirming(value => !value)}
          size="sm"
          variant="outline"
        >
          Rotate default key to SLH-DSA
        </Button>
      </div>
      {isConfirming && (
        <KeyringPasswordConfirmation
          confirmLabel="Rotate default key"
          isLoading={isLoading}
          onCancel={() => setIsConfirming(false)}
          onConfirm={onConfirm}
          testId="rotate-default-key-confirmation"
          title="Replace the default key using set_keys? The previous default key will be removed from the keyring."
        />
      )}
    </div>
  );
};
