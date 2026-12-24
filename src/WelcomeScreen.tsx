import { Button, Separator } from "@amami/components";
import { useState } from "react";

import { BatchIcon, KeyIcon, SlidersIcon } from "./assets/icons";
import AccountsImage from "./assets/onboarding/accounts.png";
import BackgroundImage from "./assets/onboarding/background_image.png";
import BatchImage from "./assets/onboarding/batch.png";
import MultisigImage from "./assets/onboarding/multisig.png";
import { AppVersion } from "./components/AppVersion";
import { MakiLogo } from "./components/MakiLogo";
import { LegacyMigrationError } from "./components/Onboarding/LegacyMigrationError";
import { useOnboardingModal } from "./components/Onboarding/useOnboardingModal";
import { Slider } from "./components/Slider";
import { type Item, SlideItem } from "./components/SliderItem";

const SliderItems: Item[] = [
  {
    id: 1,
    text: (
      <>
        <span className="font-semibold">Streamline asset management:&nbsp;</span>
        <span>one mnemonic, multiple accounts, full control.</span>
      </>
    ),

    icon: <SlidersIcon />,
    image: AccountsImage,
  },
  {
    id: 2,
    text: (
      <>
        <span>Enhance security with&nbsp;</span>
        <span className="font-semibold">Multi-sig</span>
        <span>, requiring multiple signatures for transaction executions.</span>
      </>
    ),

    icon: <KeyIcon strokeWidth="0.9" className="block-8 inline-8" />,
    image: MultisigImage,
  },
  {
    id: 3,
    text: (
      <>
        <span>Utilize the&nbsp;</span>
        <span className="font-semibold">Batch&nbsp;</span>
        <span>feature to bundle transactions, improving efficiency and reducing costs.</span>
      </>
    ),

    icon: <BatchIcon strokeWidth="0.9" className="block-8 inline-8" />,
    image: BatchImage,
  },
];

export const WelcomeScreen = (
  props: {
    migrationError?: string;
    onRetryMigration?: () => void;
  } = {}
) => {
  const { migrationError, onRetryMigration } = props;
  const [showSlider, setShowSlider] = useState(true);
  const { onOpen, modalElement } = useOnboardingModal(() => setShowSlider(true));
  const openModal = () => {
    setShowSlider(false);
    onOpen();
  };

  return (
    <div
      className="
        flex flex-col items-center justify-center gap-4 bg-cover p-15
        min-block-screen
      "
      style={{ backgroundImage: `url(${BackgroundImage})` }}
    >
      {migrationError && onRetryMigration && (
        <LegacyMigrationError onRetry={onRetryMigration} />
      )}
      {showSlider && (
        <div className="
          grid grid-cols-1 overflow-hidden rounded-[30px]
          shadow-[0px_0px_30px_rgba(0,0,0,0.30)]
          md:grid-cols-2
        ">
          <div className="
            flex items-center justify-center rounded-s-[30px] bg-surface-raised
            inline-full max-inline-165
          ">
            <div className="flex flex-col items-center p-8 max-inline-100">
              <MakiLogo className="mbe-6 block-12 inline-12" />
              <h1 className="mbe-4 text-3xl font-semibold">Welcome to Amami</h1>
              <Separator className="mbe-4 max-inline-100" />
              <p className="mbe-8 text-text-subtle">A powerful Tezos wallet</p>
              <Button onClick={openModal} size="lg" className="
                mbe-6 inline-full
              ">
                Get started
              </Button>
              <AppVersion className="text-[13px] text-text-subtle" />
            </div>
          </div>

          <div className="max-inline-165">
            <Slider>
              {SliderItems.map(item => (
                <SlideItem item={item} key={item.id} />
              ))}
            </Slider>
          </div>
        </div>
      )}
      {modalElement}
    </div>
  );
};
