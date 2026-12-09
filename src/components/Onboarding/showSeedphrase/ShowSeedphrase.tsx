import { Button, Popover, useDisclosure } from "@amami/components";
import { useState } from "react";

import { EyeIcon, EyeSlashIcon, FileCopyIcon, KeyIcon } from "../../../assets/icons";
import { MnemonicWordIndex } from "../MnemonicWordIndex";
import { ModalContentWrapper } from "../ModalContentWrapper";
import { type OnboardingStep, type ShowSeedphraseStep } from "../OnboardingStep";

const COPY_TIMEOUT = 30_000;
const COPIED_POPUP_DURATION = 2000;

export const ShowSeedphrase = ({
  goToStep,
  account,
  onSocialContinue,
  isSocialContinueLoading = false,
}: {
  goToStep: (step: OnboardingStep) => void;
  account: ShowSeedphraseStep["account"];
  onSocialContinue?: (account: ShowSeedphraseStep["account"]) => void | Promise<void>;
  isSocialContinueLoading?: boolean;
}) => {
  const [isHidden, setIsHidden] = useState(true);
  const {
    open: isPopoverOpen,
    onOpen: setIsPopoverOpen,
    onClose: setIsPopoverClose,
  } = useDisclosure();

  const handleCopy = () => {
    window.electronAPI.clipboardWriteText(account.mnemonic);
    setIsPopoverOpen();

    setTimeout(() => {
      setIsPopoverClose();
    }, COPIED_POPUP_DURATION);

    setTimeout(() => {
      window.electronAPI.clipboardClear();
    }, COPY_TIMEOUT);
  };

  return (
    <ModalContentWrapper
      icon={<KeyIcon className="block-6 inline-6" />}
      subtitle={
        account.social
          ? "These 24 words are the seed of your social wallet. Write them down and keep them safe: they are the only backup that does not depend on Google / X."
          : "Please record the following 24 words in sequence in order to restore it in the future."
      }
      title={account.social ? "Record Social Wallet Seed" : "Record Seed Phrase"}
    >
      <div className="flex flex-col">
        <div
          className="
            flex flex-wrap gap-2 overflow-y-auto select-none max-block-[50vh]
          "
        >
          {account.mnemonic.split(" ").map((item, index) => (
            <div
              className="
                flex flex-1 basis-31.5 rounded-sm border border-gray-500 p-1.5
                min-inline-max
              "
              key={index}
            >
              <MnemonicWordIndex index={index} />
              <p
                className="font-mono text-sm whitespace-nowrap"
                data-testid={`mnemonic-word-${index}`}
                style={{ WebkitTextSecurity: isHidden ? "disc" : "none" } as React.CSSProperties}
              >
                {isHidden ? "********" : item}
              </p>
            </div>
          ))}
        </div>
        <div className="mbs-5 flex justify-between gap-4 inline-full">
          <Button
            className="inline-full"
            data-testid="show-seedphrase-button"
            onClick={() => setIsHidden(!isHidden)}
            variant="outline"
          >
            {isHidden ? <EyeSlashIcon /> : <EyeIcon />}
            {isHidden ? "Show" : "Hide"}seed phrase
          </Button>
          <Popover.Root
            autoFocus={false}
            closeOnInteractOutside={false}
            open={isPopoverOpen}
            positioning={{ placement: "bottom" }}
          >
            <Popover.Trigger asChild>
              <Button className="inline-full" onClick={handleCopy} variant="outline">
                <FileCopyIcon className="stroke-gray-450" />
                Copy to clipboard
              </Button>
            </Popover.Trigger>
            <Popover.Positioner>
              <Popover.Content className="bg-white max-inline-max">
                <Popover.Arrow className="bg-white" />
                <Popover.Body className="p-[8px_12px]">
                  <p className="text-sm font-medium text-black">Copied!</p>
                </Popover.Body>
              </Popover.Content>
            </Popover.Positioner>
          </Popover.Root>
        </div>
        <Button
          className="mbs-2 inline-full"
          loading={account.social ? isSocialContinueLoading : false}
          loadingText={account.social ? "Creating account" : "Continue"}
          onClick={_ => {
            if (account.social) {
              void onSocialContinue?.(account);
              return;
            }

            goToStep({ type: "verifySeedphrase", account });
          }}
          size="lg"
        >
          {account.social ? "I already have it written down" : "OK, I've recorded it"}
        </Button>
      </div>
    </ModalContentWrapper>
  );
};
