import { Dialog, PASSWORD_MODAL_SIZE } from "@amami/components";

import { EnterPassword } from "../../../Onboarding/masterPassword/password/EnterPassword";

export const WizardPasswordPrompt = ({
  isLoading,
  onSubmit,
}: {
  isLoading: boolean;
  onSubmit: (password: string) => void;
}) => (
  <Dialog.Positioner>
    <Dialog.Content size={PASSWORD_MODAL_SIZE}>
      <Dialog.CloseTrigger aria-label="Close" />
      <EnterPassword isLoading={isLoading} onSubmit={onSubmit} />
    </Dialog.Content>
  </Dialog.Positioner>
);
