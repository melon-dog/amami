import { type Account } from "@amami/core";
import { type BigNumber } from "bignumber.js";

import { AccountDrawerActionButton } from "./AccountDrawerActionButton";
import { RenameRemoveMenuSwitch } from "./RenameRemoveMenuSwitch";
import { IncomingArrow, OutgoingArrow } from "../../assets/icons";
import { AccountTileIcon } from "../AccountTile/AccountTileIcon";
import { CloseDrawerButton } from "../CloseDrawerButton";
import { CopyableAddress } from "../CopyableText";
import { NATIVE_MULTISIG_OPERATIONS_BLOCKED_HINT } from "../SendFlow/Multisig/useNativeMultisigRevealGuard";
import { TezRecapDisplay } from "../TezRecapDisplay";

type AccountDrawerHeaderProps = {
  account: Account;
  displayBalance?: number;
  dollarBalance?: BigNumber;
  isKeyringCheckPending: boolean;
  isPending: boolean;
  nativeNeedsProof: boolean;
  onCloseDrawer?: () => void;
  onReceive: () => void;
  onSend: () => void;
  showDollarAmounts: boolean;
};

export const AccountDrawerHeader = ({
  account,
  displayBalance,
  dollarBalance,
  isKeyringCheckPending,
  isPending,
  nativeNeedsProof,
  onCloseDrawer,
  onReceive,
  onSend,
  showDollarAmounts,
}: AccountDrawerHeaderProps) => (
  <>
    <div
      className="flex items-stretch gap-3 inline-full"
      data-testid="account-drawer-header"
    >
      <div
        className="relative shrink-0 inline-18 min-block-18"
        data-testid="account-drawer-avatar"
      >
        <AccountTileIcon account={account} size="xl" stretch />
      </div>
      <div
        className="flex flex-1 flex-col justify-center gap-y-1 min-inline-0"
        data-testid="account-drawer-header-info"
      >
        <div className="flex items-center gap-2">
          <h2 className="flex-1 truncate text-base font-semibold min-inline-0">
            {account.label}
          </h2>
          <RenameRemoveMenuSwitch
            account={account}
            isKeyringCheckPending={isKeyringCheckPending}
            isPending={isPending}
            onCloseDrawer={onCloseDrawer}
          />
          {onCloseDrawer && <CloseDrawerButton onClose={onCloseDrawer} />}
        </div>
        <div className="min-inline-0">
          <CopyableAddress
            copyIconSize={16}
            formatAddress={false}
            pkh={account.address.pkh}
            textClassName="font-mono"
            truncateLength={21}
          />
        </div>
        <div className="flex items-center gap-2 min-inline-0">
          {displayBalance !== undefined && (
            <TezRecapDisplay
              balance={displayBalance}
              compact
              dollarBalance={showDollarAmounts ? dollarBalance : undefined}
            />
          )}
          <div className="ms-auto flex shrink-0 items-center gap-1">
            <AccountDrawerActionButton
              compact
              disabled={isPending || nativeNeedsProof}
              hint={
                isPending
                  ? "Initialize this account before sending."
                  : NATIVE_MULTISIG_OPERATIONS_BLOCKED_HINT
              }
              icon={<OutgoingArrow className="block-5 inline-5" stroke="currentColor" />}
              label="Send"
              onClick={onSend}
            />
            <AccountDrawerActionButton
              compact
              icon={<IncomingArrow className="block-5 inline-5" stroke="currentColor" />}
              label="Receive"
              onClick={onReceive}
            />
          </div>
        </div>
      </div>
    </div>

    {nativeNeedsProof && (
      <p
        className="mbs-2 text-xs text-warning-light"
        data-testid="native-multisig-setup-blocked-hint"
      >
        {NATIVE_MULTISIG_OPERATIONS_BLOCKED_HINT}
      </p>
    )}
  </>
);
