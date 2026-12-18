import { Button } from "@amami/components";
import { type ImplicitAccount } from "@amami/core";
import { type Keyring } from "@amami/pq-crypto";
import { useAsyncActionHandler } from "@amami/state";
import { useState } from "react";

import { useToast } from "../../hooks/useToast";
import { Select } from "../Select";
import { KeyringPasswordConfirmation } from "./KeyringPasswordConfirmation";
import {
  ROTATE_DEFAULT_KEY_SCHEMES,
  type RotateDefaultKeyScheme,
  useRotateDefaultKey,
} from "./useRotateDefaultKey";

const SCHEME_LABELS: Record<RotateDefaultKeyScheme, string> = {
  "ml-dsa-44": "ML-DSA-44 (recommended for daily use)",
  "slh-dsa-sha2-128s": "SLH-DSA-SHA2-128s (maximum security)",
};

export const RotateDefaultKeySection = ({
  account,
  keyring,
  onRotated,
  isDisabled = false,
}: {
  account: ImplicitAccount;
  keyring: Keyring;
  onRotated: (keyring: Keyring) => void;
  isDisabled?: boolean;
}) => {
  const rotateDefaultKey = useRotateDefaultKey();
  const { isLoading, handleAsyncAction } = useAsyncActionHandler();
  const toast = useToast();
  const [isConfirming, setIsConfirming] = useState(false);
  const [scheme, setScheme] = useState<RotateDefaultKeyScheme>("ml-dsa-44");
  const defaultEntry = keyring.keys.find(key => key.name === "default");

  if (!defaultEntry || account.type === "ledger") {
    return null;
  }

  const onConfirm = (password: string) =>
    handleAsyncAction(async () => {
      const updated = await rotateDefaultKey({ account, keyring, password, scheme });
      onRotated(updated);
      setIsConfirming(false);
      toast({
        description: `Default key rotated to ${SCHEME_LABELS[scheme].split(" (")[0]}.`,
        status: "success",
      });
    });

  return (
    <div className="flex flex-col gap-3">
      <div>
        <label className="mbe-1 block text-xs text-gray-400" htmlFor="rotate-default-scheme">
          New default key scheme
        </label>
        <Select
          onChange={value => setScheme(value as RotateDefaultKeyScheme)}
          options={ROTATE_DEFAULT_KEY_SCHEMES.map(value => ({
            value,
            label: SCHEME_LABELS[value],
          }))}
          selected={{
            value: scheme,
            label: SCHEME_LABELS[scheme],
          }}
          testId="rotate-default-key-scheme"
        />
      </div>
      <div className="flex justify-end">
        <Button
          data-testid="rotate-default-key"
          disabled={isDisabled}
          onClick={() => setIsConfirming(value => !value)}
          size="sm"
          variant="outline"
        >
          Rotate default key
        </Button>
      </div>
      {isConfirming && (
        <KeyringPasswordConfirmation
          confirmLabel="Rotate default key"
          isLoading={isLoading}
          onCancel={() => setIsConfirming(false)}
          onConfirm={onConfirm}
          testId="rotate-default-key-confirmation"
          title={`Replace the default key with a new ${SCHEME_LABELS[scheme].split(" (")[0]} key using set_keys? The previous default key will be removed from the keyring.`}
        />
      )}
    </div>
  );
};
