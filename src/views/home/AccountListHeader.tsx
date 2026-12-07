import { Button } from "@amami/components";

import { AddAccountIcon } from "../../assets/icons";
import { useOnboardingModal } from "../../components/Onboarding/useOnboardingModal";

export const AccountListHeader = () => {
  const { onOpen, modalElement } = useOnboardingModal();
  return (
    <div className="mbs-3 mbe-4 flex flex-row-reverse pe-6">
      <Button className="pe-0" onClick={onOpen} variant="CTAWithIcon">
        <AddAccountIcon stroke="currentcolor" />
        <p className="ms-1 text-sm">Add Account</p>
      </Button>
      {modalElement}
    </div>
  );
};
