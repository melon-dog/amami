import { Button, useDynamicModalActions } from "@amami/components";
import { useIsSocialPassphraseSet } from "@amami/state";

import { type PropsWithChildren } from "react";

import { DAppsDrawerCard } from "./DAppsDrawerCard";
import { ErrorLogsDrawerCard } from "./ErrorLogsDrawerCard";
import { HiddenAccountsDrawerCard } from "./HiddenAccountsDrawerCard";
import { NetworkSettingsDrawerCard } from "./network/NetworkSettingsDrawerCard";
import { PreferencesDrawerCard } from "./preferences/PreferencesDrawerCard";
import { ChangeSocialPassphrase } from "./socialPassphrase/ChangeSocialPassphrase";
import { RevealSocialPassphrase } from "./socialPassphrase/RevealSocialPassphrase";
import { DownloadIcon } from "../../assets/icons";
import { ChangePasswordForm } from "../../components/ChangePassword/ChangePasswordForm";
import { ClickableCard, SettingsCardWithDrawerIcon } from "../../components/ClickableCard";
import { useOffboardingModal } from "../../components/Offboarding/useOffboardingModal";
import { useSaveBackup } from "../../utils/useSaveBackup";

export const SettingsView = () => (
  <div className="flex flex-col block-full">
    <div className="overflow-y-scroll">
      <div className="mbs-4">
        <GeneralSection />
      </div>
      <SocialSection />
      <BackupSection />
      <AdvancedSection />
    </div>
  </div>
);

const GeneralSection = () => (
  <SectionContainer title="General">
    <NetworkSettingsDrawerCard />
    <PreferencesDrawerCard />
    <HiddenAccountsDrawerCard />
    <ErrorLogsDrawerCard />
  </SectionContainer>
);

const SocialSection = () => {
  const isSocialPassphraseSet = useIsSocialPassphraseSet();
  const { openWith } = useDynamicModalActions();

  if (!isSocialPassphraseSet) {
    return null;
  }

  return (
    <SectionContainer title="Social Accounts">
      <SettingsCardWithDrawerIcon
        left="Reveal Social Passphrase"
        isSelected={false}
        onClick={() => openWith(<RevealSocialPassphrase />)}
      />
      <SettingsCardWithDrawerIcon
        left="Change Social Passphrase"
        isSelected={false}
        onClick={() => openWith(<ChangeSocialPassphrase />)}
      />
    </SectionContainer>
  );
};

const BackupSection = () => {
  const { onOpen, content } = useSaveBackup();

  return (
    <SectionContainer title="Backup">
      {content}
      <ClickableCard isSelected={false} onClick={onOpen}>
        <div className="flex items-center justify-between">
          <h2 className="text-sm leading-[1.2] font-semibold">Download backup file</h2>
          <Button className="block-9.5 inline-9.5" onClick={onOpen} unstyled>
            <DownloadIcon className="block-4 inline-4" />
          </Button>
        </div>
      </ClickableCard>
    </SectionContainer>
  );
};

const AdvancedSection = () => {
  const { modalElement: OffboardingModal, onOpen: onOpenOffboardingModal } = useOffboardingModal();
  const { openWith } = useDynamicModalActions();

  return (
    <SectionContainer title="Advanced Settings">
      <DAppsDrawerCard />
      <SettingsCardWithDrawerIcon
        left="Off-board Wallet"
        isSelected={false}
        onClick={onOpenOffboardingModal}
      />
      <SettingsCardWithDrawerIcon
        left="Change Password"
        isSelected={false}
        onClick={() => openWith(<ChangePasswordForm />)}
      />
      {OffboardingModal}
    </SectionContainer>
  );
};

const SectionContainer = ({ title, children }: PropsWithChildren<{ title: string }>) => (
  <div className="mbs-2">
    <div className="flex">
      <div className="inline-137.5">
        <h2 className="mbe-4 text-lg leading-[1.2] font-semibold">{title}</h2>
        {children}
      </div>
    </div>
  </div>
);
