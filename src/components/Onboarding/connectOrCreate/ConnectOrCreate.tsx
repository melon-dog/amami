import { Button } from "@amami/components";
import { isSocialLoginEnabled } from "@amami/social-auth";

import { OnboardWithFacebookButton } from "./OnboardWithFacebookButton";
import { OnboardWithGoogleButton } from "./OnboardWithGoogleButton";
import { OnboardWithRedditButton } from "./OnboardWithRedditButton";
import { OnboardWithTwitterButton } from "./OnboardWithTwitterButton";
import { WalletPlusIcon } from "../../../assets/icons";
import { IS_DEV } from "../../../env";
import { ModalContentWrapper } from "../ModalContentWrapper";
import { type OnboardingStep } from "../OnboardingStep";

export const ConnectOrCreate = ({
  goToStep,
  closeModal,
}: {
  goToStep: (step: OnboardingStep) => void;
  closeModal: () => void;
}) => (
  <ModalContentWrapper icon={<WalletPlusIcon />} title="Connect or Create Account">
    <div className="flex flex-col gap-4 inline-full">
      <Button className="inline-full" onClick={_ => goToStep({ type: "notice" })} size="lg">
        Create a new Account
      </Button>
      <Button
        className="inline-full"
        onClick={_ => goToStep({ type: "connectOptions" })}
        size="lg"
        variant="tertiary"
      >
        I already have a wallet
      </Button>
      {IS_DEV && (
        <Button
          className="inline-full"
          onClick={_ => goToStep({ type: "fakeAccount" })}
          size="lg"
          variant="tertiary"
        >
          Add a Fake Account
        </Button>
      )}
      {isSocialLoginEnabled() && (
        <>
          <div className="flex items-center pbs-3.5 pbe-1.5 inline-full">
            <div className="flex-1 bg-white/10 block-px" />
            <p className="
              line-clamp-1 text-center text-sm text-gray-400 min-inline-40
            ">
              Continue with social
            </p>
            <div className="flex-1 bg-white/10 block-px" />
          </div>
          <div className="flex justify-center gap-3">
            <OnboardWithGoogleButton onAuth={closeModal} />
            <OnboardWithFacebookButton onAuth={closeModal} />
            <OnboardWithTwitterButton onAuth={closeModal} />
            {/* <OnboardWithEmailButton onAuth={closeModal} /> */}
            <OnboardWithRedditButton onAuth={closeModal} />
          </div>
        </>
      )}
    </div>
  </ModalContentWrapper>
);
