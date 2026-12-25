import { useImplicitAccounts } from "@amami/state";
import { Button, ButtonLink } from "@amami/components";

import { useOffboardingModal } from "./Offboarding/useOffboardingModal";
import { ModalContentWrapper } from "./Onboarding/ModalContentWrapper";
import { NoticeIcon, ReloadIcon } from "../assets/icons";
import BackgroundImage from "../assets/onboarding/background_image.png";
import { useSaveBackup } from "../utils/useSaveBackup";

const feedbackEmailBodyTemplate =
  "What is it about? (if a bug report please consider including your account address) %0A PLEASE FILL %0A%0A What is the feedback? %0A PLEASE FILL";

const refresh = () => {
  window.location.href = "/";
};

export const ErrorPage = () => {
  const { modalElement: OffboardingModal, onOpen: onOpenOffboardingModal } = useOffboardingModal();
  const { content: saveBackupModal, onOpen: saveBackup } = useSaveBackup();

  const isLoggedIn = useImplicitAccounts().length > 0;

  return (
    <div
      className="flex items-center justify-center bg-cover p-15 block-screen"
      style={{ backgroundImage: BackgroundImage }}
    >
      {saveBackupModal}
      <div className="
        rounded-lg border border-border bg-surface p-10 shadow-xl inline-120
      ">
        <ModalContentWrapper
          icon={<NoticeIcon />}
          subtitle="Please refresh the app or use one of the following options:"
          title="Oops! Something went wrong!"
        >
          <div className="flex flex-col gap-4 inline-full">
            <a
              className="
                mbs-3.5 block fill-primary text-primary
                hover:fill-primary-light hover:text-primary-light
              "
              href="/"
              onClick={event => {
                event.preventDefault();
                refresh();
              }}
            >
              <div className="flex items-center justify-center">
                <ReloadIcon className="me-1.75" />
                <h2 className="inline text-base/5.5 font-semibold">Refresh</h2>
              </div>
            </a>

            {isLoggedIn && (
              <Button
                className="rounded-sm border-border-strong inline-full"
                onClick={saveBackup}
                size="lg"
                variant="tertiary"
              >
                Save Backup
              </Button>
            )}

            <ButtonLink
              className="rounded-sm inline-full"
              href={`mailto:JackTezos@proton.me?subject=Amami feedback&body=${feedbackEmailBodyTemplate}`}
              rel="noopener noreferrer"
              size="lg"
              target="_blank"
            >
              Report Error
            </ButtonLink>

            {isLoggedIn && (
              <Button
                className="rounded-sm inline-full"
                onClick={onOpenOffboardingModal}
                size="lg"
                variant="warning"
              >
                Off-board Wallet
              </Button>
            )}
          </div>
        </ModalContentWrapper>
      </div>
      {OffboardingModal}
    </div>
  );
};
