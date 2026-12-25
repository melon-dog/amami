import { Button, Checkbox } from "@amami/components";
import { useState } from "react";

import { DocumentIcon } from "../../../assets/icons";
import { PRIVACY_POLICY_URL, TERMS_OF_SERVICE_URL } from "../../../views/urls";
import { ModalContentWrapper } from "../ModalContentWrapper";
import { type OnboardingStep } from "../OnboardingStep";

export const Eula = ({ goToStep }: { goToStep: (step: OnboardingStep) => void }) => {
  const [isChecked, setIsChecked] = useState(false);
  return (
    <ModalContentWrapper icon={<DocumentIcon />} title="Accept to Continue">
      <>
        <Checkbox.Root
          className="-mbs-5 mbe-6 font-semibold"
          onCheckedChange={e => setIsChecked(e.checked === true)}
        >
          <Checkbox.HiddenInput />
          <Checkbox.Control>
            <Checkbox.Indicator />
          </Checkbox.Control>
          <Checkbox.Label>
            <div className="mbs-5">
              I confirm that I have read and agreed with the{" "}
              <a
                className="
                  underline
                  hover:text-primary
                "
                href={TERMS_OF_SERVICE_URL}
                rel="noopener noreferrer"
                target="_blank"
              >
                Terms of Service
              </a>{" "}
              and the{" "}
              <a
                className="
                  underline
                  hover:text-primary
                "
                href={PRIVACY_POLICY_URL}
                rel="noopener noreferrer"
                target="_blank"
              >
                Privacy Policy
              </a>
            </div>
          </Checkbox.Label>
        </Checkbox.Root>
        <Button
          className="inline-full"
          disabled={!isChecked}
          onClick={() => {
            goToStep({ type: "connectOrCreate" });
          }}
          size="lg"
        >
          Continue
        </Button>
      </>
    </ModalContentWrapper>
  );
};
