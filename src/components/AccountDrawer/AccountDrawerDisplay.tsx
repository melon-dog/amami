import {
  type Account,
  type FA12TokenBalance,
  type FA2TokenBalance,
  type NFTBalance,
} from "@amami/core";
import { useSelectedNetwork, useSyncAccountKeyringOnMount } from "@amami/state";

import { AccountDrawerHeader } from "./AccountDrawerHeader";
import { AssetsPanel, type AssetsPanelTab } from "./AssetsPanel/AssetsPanel";
import { useAccountDrawerBalance } from "./useAccountDrawerBalance";
import { useNativeMultisigNeedsProof, useNativeMultisigRevealGuard } from "../SendFlow/Multisig/useNativeMultisigRevealGuard";

type Props = {
  onSend: () => void;
  onReceive?: () => void;
  onCloseDrawer?: () => void;
  tokens?: Array<FA12TokenBalance | FA2TokenBalance>;
  nfts?: NFTBalance[];
  account: Account;
  initialAssetsTab?: AssetsPanelTab;
};

export const AccountDrawerDisplay = ({
  onSend,
  onReceive = () => { },
  onCloseDrawer,
  tokens,
  nfts,
  account,
  initialAssetsTab,
}: Props) => {
  const nativeNeedsProof = useNativeMultisigNeedsProof(account);
  const { run: runNativeMultisigAction } = useNativeMultisigRevealGuard();
  const network = useSelectedNetwork();
  const implicitAccount = account.type === "multisig" ? undefined : account;
  const isKeyringCheckPending = useSyncAccountKeyringOnMount(implicitAccount, network);
  const { displayBalance, dollarBalance, isPending, showDollarAmounts } =
    useAccountDrawerBalance(account);

  return (
    <div
      className="z-2 flex flex-col pe-7.5 block-full"
      data-testid={`account-card-${account.address.pkh}`}
    >
      <AccountDrawerHeader
        account={account}
        displayBalance={displayBalance}
        dollarBalance={dollarBalance}
        isKeyringCheckPending={Boolean(isKeyringCheckPending)}
        isPending={isPending}
        nativeNeedsProof={nativeNeedsProof}
        onCloseDrawer={onCloseDrawer}
        onReceive={onReceive}
        onSend={() => void runNativeMultisigAction(account, onSend)}
        showDollarAmounts={showDollarAmounts}
      />
      <AssetsPanel
        account={account}
        initialTab={initialAssetsTab}
        isKeyringCheckPending={Boolean(isKeyringCheckPending)}
        nfts={nfts}
        tokens={tokens}
      />
    </div>
  );
};
