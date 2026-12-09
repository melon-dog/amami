import { useDynamicModalActions } from "@amami/components";

import { SettingsCardWithDrawerIcon } from "../../../components/ClickableCard";
import { ChangeSocialPassphrase } from "./ChangeSocialPassphrase";
import { RevealSocialPassphrase } from "./RevealSocialPassphrase";

export const SocialPassphraseDrawerBody = () => {
  const { openWith } = useDynamicModalActions();

  return (
    <div className="flex flex-col block-full">
      <h2 className="mbe-6 text-xl font-semibold">Social Passphrase</h2>
      <p className="mbe-6 text-sm text-gray-400">
        Manage the passphrase used to derive and recover your social wallets.
      </p>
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
    </div>
  );
};
