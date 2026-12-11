import { useDynamicModalActions } from "@amami/components";
import { useOwnedAccount } from "@amami/state";
import { type RawPkh } from "@amami/tezos";

import { AccountDrawerDisplay } from "./AccountDrawerDisplay";
import { type AssetsPanelTab } from "./AssetsPanel/AssetsPanel";
import { ReceiveModal } from "../ReceiveModal";
import { FormPage as SendTezForm } from "../SendFlow/Tez/FormPage";

// TODO: replace current component with the underlying one
export const AccountCard = ({
  accountPkh,
  initialAssetsTab,
  onCloseDrawer,
}: {
  accountPkh: RawPkh;
  initialAssetsTab?: AssetsPanelTab;
  onCloseDrawer?: () => void;
}) => {
  const account = useOwnedAccount(accountPkh);

  const { openWith } = useDynamicModalActions();

  if (!account) {
    return null;
  }

  return (
    <AccountDrawerDisplay
      account={account}
      initialAssetsTab={initialAssetsTab}
      onCloseDrawer={onCloseDrawer}
      onReceive={() => openWith(<ReceiveModal pkh={accountPkh} />)}
      onSend={() => openWith(<SendTezForm sender={account} />)}
    />
  );
};
