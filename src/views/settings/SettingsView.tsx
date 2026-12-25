import { useDynamicModalActions } from "@amami/components";
import { useIsPasswordSet } from "@amami/state";

import { DAppsDrawerCard } from "./DAppsDrawerCard";
import { ErrorLogsDrawerCard } from "./ErrorLogsDrawerCard";
import { HiddenAccountsDrawerCard } from "./HiddenAccountsDrawerCard";
import { NetworkSettingsDrawerCard } from "./network/NetworkSettingsDrawerCard";
import { PreferencesDrawerCard } from "./preferences/PreferencesDrawerCard";
import { DownloadIcon, KeyIcon } from "../../assets/icons";
import { ChangePasswordForm } from "../../components/ChangePassword/ChangePasswordForm";
import { PageContent } from "../../components/PageContent";
import { SectionCard } from "../../components/SectionCard";
import { SettingsButtonRow, SettingsCardWithDrawerIcon } from "../../components/SettingsRows";
import { useOffboardingModal } from "../../components/Offboarding/useOffboardingModal";
import { useSaveBackup } from "../../utils/useSaveBackup";
import { WalletSecretsModal } from "./secrets/WalletSecretsModal";

export const SettingsView = () => (
  <PageContent>
    <div className="mbs-4">
      <GeneralSection />
    </div>
    <BackupSection />
    <AdvancedSection />
  </PageContent>
);

const GeneralSection = () => (
  <SectionCard title="General">
    <NetworkSettingsDrawerCard />
    <PreferencesDrawerCard />
    <HiddenAccountsDrawerCard />
    <ErrorLogsDrawerCard />
  </SectionCard>
);

const BackupSection = () => {
  const { onOpen, content } = useSaveBackup();
  const { openWith } = useDynamicModalActions();

  return (
    <SectionCard title="Backup">
      <SettingsButtonRow onClick={onOpen}>
        <h2 className="text-sm/tight font-semibold">Download backup file</h2>
        <DownloadIcon className="block-4 inline-4" />
      </SettingsButtonRow>
      <SettingsButtonRow onClick={() => openWith(<WalletSecretsModal />)}>
        <h2 className="text-sm/tight font-semibold">Inspect wallet secrets</h2>
        <KeyIcon className="block-4 inline-4" />
      </SettingsButtonRow>
      {content}
    </SectionCard>
  );
};

const AdvancedSection = () => {
  const { modalElement: OffboardingModal, onOpen: onOpenOffboardingModal } = useOffboardingModal();
  const { openWith } = useDynamicModalActions();
  const isPasswordSet = useIsPasswordSet();

  return (
    <SectionCard title="Advanced Settings">
      <DAppsDrawerCard />
      <SettingsCardWithDrawerIcon
        left="Off-board Wallet"
        isSelected={false}
        onClick={onOpenOffboardingModal}
      />
      {isPasswordSet && (
        <SettingsCardWithDrawerIcon
          left="Change Password"
          isSelected={false}
          onClick={() => openWith(<ChangePasswordForm />)}
        />
      )}
      {OffboardingModal}
    </SectionCard>
  );
};
