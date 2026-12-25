import { Button, Checkbox } from "@amami/components";

import { useState } from "react";

import { KeyIcon } from "../../../assets/icons";
import { HashText } from "../../HashText";
import { ModalContentWrapper } from "../ModalContentWrapper";

export const SpecialRecoveryPhraseNotice = ({
  pkh,
  onBack,
  onConfirm,
}: {
  pkh: string;
  onBack: () => void;
  onConfirm: () => void;
}) => {
  const [hasVerifiedAddress, setHasVerifiedAddress] = useState(false);

  return (
    <ModalContentWrapper
      icon={<KeyIcon className="block-6 inline-6" />}
      subtitle="This phrase uses a special recovery format. It is not a standard BIP-39 seed phrase, so it will be imported as a key account."
      title="Special Recovery Phrase Detected"
    >
      <div className="flex flex-col items-center inline-full">
        <p className="text-center text-sm font-semibold text-warning">
          Only continue if this phrase comes from a wallet you control. Never use a phrase someone
          sent you.
        </p>
        <p className="mbs-4 text-sm text-text-muted">Account address</p>
        <p className="mbs-2 text-center font-mono text-sm">
          <HashText hash={pkh} />
        </p>
        <p className="mbs-4 text-center text-sm/4.5 text-text-muted">
          Make sure it matches the address shown in the wallet this phrase came from.
        </p>
        <Checkbox.Root
          checked={hasVerifiedAddress}
          className="mbs-4 items-start text-text-muted inline-full"
          onCheckedChange={({ checked }) => setHasVerifiedAddress(checked)}
        >
          <Checkbox.HiddenInput />
          <Checkbox.Control>
            <Checkbox.Indicator />
          </Checkbox.Control>
          <Checkbox.Label>
            <p className="text-start text-sm">
              I have verified this address matches the wallet this phrase came from.
            </p>
          </Checkbox.Label>
        </Checkbox.Root>
        <Button
          className="mbs-6 inline-full"
          disabled={!hasVerifiedAddress}
          onClick={onConfirm}
          size="lg"
        >
          Import key account
        </Button>
        <Button className="mbs-4 inline-full" onClick={onBack} size="lg" variant="tertiary">
          Back
        </Button>
      </div>
    </ModalContentWrapper>
  );
};
