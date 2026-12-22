import { generate24WordMnemonic } from "@amami/state";
import { Button, List } from "@amami/components";

import { NoticeIcon } from "../../../assets/icons";
import { ModalContentWrapper } from "../ModalContentWrapper";
import { type OnboardingStep } from "../OnboardingStep";

export const Notice = ({ goToStep }: { goToStep: (step: OnboardingStep) => void }) => {
  const noticeItems = [
    {
      content: "Write down your seed phrase and store it in a safe place.",
    },
    {
      content: "Make sure there is no one around you or looking over your shoulder.",
    },
    {
      content: "Do not store Seed Phrase on your device.",
    },
    {
      content: "Do not take a screenshot of your Seed Phrase.",
    },
  ];

  return (
    <ModalContentWrapper
      icon={<NoticeIcon />}
      subtitle="Please read the following before you continue to see your secret Seed Phrase."
      title="Important Notice"
    >
      <div>
        <List.Root className="gap-4" variant="onboardingNotice">
          {noticeItems.map((item, index) => (
            <List.Item className="text-[16px] font-semibold" key={index}>
              {item.content}
            </List.Item>
          ))}
        </List.Root>
        <Button
          className="mbs-7 inline-full"
          onClick={() =>
            goToStep({
              type: "showSeedphrase",
              account: {
                type: "mnemonic",
                mnemonic: generate24WordMnemonic(),
                isNewSeed: true,
              },
            })
          }
          size="lg"
        >
          I understand
        </Button>
        <Button
          className="mbs-4 inline-full"
          onClick={() => goToStep({ type: "restoreMnemonic" })}
          size="lg"
          variant="tertiary"
        >
          I already have a Seed Phrase
        </Button>
      </div>
    </ModalContentWrapper>
  );
};
