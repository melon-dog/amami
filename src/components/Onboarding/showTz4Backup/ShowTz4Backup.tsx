import { type SecretKeyAccount } from "@amami/core";
import { type EncryptedData } from "@amami/crypto";
import { useAsyncActionHandler, useSavePreparedSecretKeyAccount } from "@amami/state";
import { Button, Checkbox } from "@amami/components";
import { useState } from "react";

import { EyeIcon, EyeSlashIcon, KeyIcon } from "../../../assets/icons";
import { useToast } from "../../../hooks/useToast";
import { Tz4LearnMoreLink } from "../../Tz4LearnMoreLink";
import { ModalContentWrapper } from "../ModalContentWrapper";
import { SecretCopyButton } from "../SecretCopyButton";

const SECRET_KEY_GROUP_SIZE = 6;

const groupSecretKey = (secretKey: string) => {
  const groups: string[] = [];
  for (let index = 0; index < secretKey.length; index += SECRET_KEY_GROUP_SIZE) {
    groups.push(secretKey.slice(index, index + SECRET_KEY_GROUP_SIZE));
  }
  return groups;
};

export const ShowTz4Backup = ({
  secretKey,
  account,
  encryptedSecretKey,
  onClose,
}: {
  secretKey: string;
  account: SecretKeyAccount;
  encryptedSecretKey: EncryptedData;
  onClose: () => void;
}) => {
  const [isHidden, setIsHidden] = useState(true);
  const [isBackupConfirmed, setIsBackupConfirmed] = useState(false);
  const savePreparedSecretKeyAccount = useSavePreparedSecretKeyAccount();
  const { isLoading, handleAsyncAction } = useAsyncActionHandler();
  const toast = useToast();

  const onConfirm = () =>
    handleAsyncAction(async () => {
      await savePreparedSecretKeyAccount({ account, encryptedSecretKey });
      toast({ description: "tz4 address created!", status: "success" });
      onClose();
    });

  return (
    <ModalContentWrapper
      icon={<KeyIcon className="block-6 inline-6" />}
      subtitle="Save this tz4 secret key somewhere safe. It is not derived from your seed phrase and Amami will not show it again."
      title="Record tz4 Secret Key"
    >
      <div className="flex flex-col inline-full">
        <div
          className="mbe-4 rounded-sm border border-border-strong p-3"
          data-testid="tz4-secret-box"
        >
          <div className="mbe-2 flex items-center justify-between gap-2">
            <p className="
              text-xs font-semibold tracking-wide text-text-muted uppercase
            ">
              Secret key · tz4 (BLS)
            </p>
            <Button
              aria-label={isHidden ? "Show secret key" : "Hide secret key"}
              aria-pressed={!isHidden}
              data-testid="show-tz4-secret-key-button"
              onClick={() => setIsHidden(!isHidden)}
              size="xs"
              variant="ghost"
            >
              {isHidden ? <EyeSlashIcon /> : <EyeIcon />}
            </Button>
          </div>
          <p
            aria-hidden={isHidden}
            className="
              flex flex-wrap gap-x-2 gap-y-1 font-mono text-sm select-none
            "
            data-testid="tz4-secret-key"
            style={{ WebkitTextSecurity: isHidden ? "disc" : "none" } as React.CSSProperties}
          >
            {groupSecretKey(isHidden ? "*".repeat(secretKey.length) : secretKey).map(
              (group, index) => (
                <span key={index}>{group}</span>
              )
            )}
          </p>
          <span className="sr-only" role="status">
            {isHidden ? "Secret key hidden" : "Secret key shown"}
          </span>
        </div>
        <SecretCopyButton value={secretKey} />
        <div className="
          mbs-4 flex flex-wrap items-baseline justify-center gap-x-1.5
        ">
          <p className="text-center text-xs text-warning">
            Anyone with this key controls the tz4 address.
          </p>
          <Tz4LearnMoreLink className="text-xs" />
        </div>
        <Checkbox.Root
          checked={isBackupConfirmed}
          className="mbs-4"
          disabled={isLoading}
          onCheckedChange={({ checked }) => setIsBackupConfirmed(checked)}
        >
          <Checkbox.HiddenInput />
          <Checkbox.Control>
            <Checkbox.Indicator />
          </Checkbox.Control>
          <Checkbox.Label>I have saved this secret key</Checkbox.Label>
        </Checkbox.Root>
        <Button
          className="mbs-2 inline-full"
          disabled={!isBackupConfirmed || isLoading}
          loading={isLoading}
          onClick={onConfirm}
          size="lg"
        >
          Continue
        </Button>
      </div>
    </ModalContentWrapper>
  );
};
