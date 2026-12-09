import { Button } from "@amami/components";

import { KeyIcon } from "../../../assets/icons";
import { ModalContentWrapper } from "../ModalContentWrapper";

export const SpecialRecoveryPhraseNotice = ({
  pkh,
  onBack,
  onConfirm,
}: {
  pkh: string;
  onBack: () => void;
  onConfirm: () => void;
}) => (
  <ModalContentWrapper
    icon={<KeyIcon className="block-6 inline-6" />}
    subtitle="This phrase uses a special recovery format. It is not a standard BIP-39 seed phrase, so it will be imported as a key account."
    title="Special Recovery Phrase Detected"
  >
    <div className="flex flex-col items-center inline-full">
      <p className="text-sm text-gray-400">Account address</p>
      <p className="mbs-2 text-center font-mono text-sm break-all">{pkh}</p>
      <p className="mbs-4 text-center text-sm/4.5 text-gray-400">
        Make sure it matches the address shown in the wallet where this phrase was created.
      </p>
      <Button className="mbs-8 inline-full" onClick={onConfirm} size="lg">
        Import key account
      </Button>
      <Button className="mbs-4 inline-full" onClick={onBack} size="lg" variant="tertiary">
        Back
      </Button>
    </div>
  </ModalContentWrapper>
);
