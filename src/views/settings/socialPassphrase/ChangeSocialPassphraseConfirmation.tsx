import { Dialog } from "@amami/components";

import { GeneratedSocialPassphrase } from "../../../components/SocialPassphrase/GeneratedSocialPassphrase";

export const ChangeSocialPassphraseConfirmation = ({
  isLoading,
  onContinue,
  passphrase,
}: {
  isLoading: boolean;
  onContinue: () => void | Promise<void>;
  passphrase: string;
}) => (
  <Dialog.Positioner>
    <Dialog.Content>
      <Dialog.CloseTrigger aria-label="Close" />
      <Dialog.Header>
        <h2 className="font-semibold">Record New Social Passphrase</h2>
      </Dialog.Header>
      <Dialog.Body>
        <p className="mbe-4 text-sm text-orange">
          Write down these 10 words. They will replace the current social passphrase.
        </p>
        <GeneratedSocialPassphrase
          continueLabel="Change Passphrase"
          isLoading={isLoading}
          onContinue={onContinue}
          passphrase={passphrase}
        />
      </Dialog.Body>
    </Dialog.Content>
  </Dialog.Positioner>
);
