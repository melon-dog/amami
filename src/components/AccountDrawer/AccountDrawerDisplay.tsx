import { IconButton, useDynamicModalActions } from "@amami/components";
import {
  type Account,
  type FA12TokenBalance,
  type FA2TokenBalance,
  type NFTBalance,
} from "@amami/core";
import { useAccountBalance, useTezToDollar } from "@amami/state";
import { mutezToTez } from "@amami/tezos";

import { type ReactElement } from "react";

import { AssetsPanel } from "./AssetsPanel/AssetsPanel";
import { MultisigApprovers } from "./MultisigApprovers";
import { RenameRemoveMenuSwitch } from "./RenameRemoveMenuSwitch";
import { BakerIcon, IncomingArrow, OutgoingArrow, PlusIcon } from "../../assets/icons";
import { accountIconGradient } from "../AccountTile/AccountTile";
import { AccountTileIcon } from "../AccountTile/AccountTileIcon";
import { AddressPill } from "../AddressPill/AddressPill";
import { useOpenBuyTez } from "../BuyTez/useOpenBuyTez";
import { NoticeModal as DelegateNoticeModal } from "../SendFlow/Delegation/NoticeModal";
import { TezRecapDisplay } from "../TezRecapDisplay";

type Props = {
  onSend: () => void;
  onReceive?: () => void;
  onCloseDrawer?: () => void;
  tokens?: Array<FA12TokenBalance | FA2TokenBalance>;
  nfts?: NFTBalance[];
  account: Account;
};

const RoundButton = ({
  icon,
  label,
  onClick = () => { },
}: {
  label: string;
  icon: ReactElement;
  onClick?: () => void;
}) => (
  <div
    className="
      group mx-6 cursor-pointer text-center text-gray-300
      hover:text-green
    "
    data-testid="account-drawer-cta-button"
    onClick={onClick}
  >
    <IconButton
      className="
        mbe-2
        group-hover:bg-gray-500
      "
      aria-label="button"
      size="lg"
      variant="circle_without_color"
    >
      {icon}
    </IconButton>
    <p className="cursor-pointer text-sm">{label}</p>
  </div>
);

export const AccountDrawerDisplay = ({
  onSend,
  onReceive = () => { },
  onCloseDrawer,
  tokens,
  nfts,
  account,
}: Props) => {
  const isMultisig = account.type === "multisig";
  const { openWith } = useDynamicModalActions();
  const openBuyTez = useOpenBuyTez();
  const pkh = account.address.pkh;
  const balance = useAccountBalance(pkh);
  const tezToDollar = useTezToDollar();
  const dollarBalance =
    balance === undefined ? undefined : tezToDollar(mutezToTez(balance).toFixed());

  return (
    <div
      // crutch for the sticky background gradient

      className="
        z-2 -mbs-21.5 flex flex-col items-center pe-7.5 pbs-21.5 block-full
      "
      data-testid={`account-card-${account.address.pkh}`}
      style={{
        background: accountIconGradient({
          account,
          radius: "350px",
          opacity: "35",
          mainBackgroundColor: "transparent",
          left: "300px",
          top: "-125px",
        }),
      }}
    >
      <AccountTileIcon account={account} size="lg" />
      <h2 className="mbs-6 text-base font-semibold">{account.label}</h2>
      <div className="mbs-2 mbe-7.5 flex items-center">
        <AddressPill className="me-1" address={account.address} mode="no_icons" />
        <RenameRemoveMenuSwitch account={account} onCloseDrawer={onCloseDrawer} />
      </div>
      {balance && <TezRecapDisplay balance={balance} center dollarBalance={dollarBalance} />}
      <div className="mbs-8.5 flex items-center justify-center">
        <RoundButton
          icon={<OutgoingArrow className="block-6 inline-6" stroke="currentcolor" />}
          label="Send"
          onClick={onSend}
        />
        <RoundButton
          icon={<IncomingArrow className="block-6 inline-6" stroke="currentcolor" />}
          label="Receive"
          onClick={onReceive}
        />
        {!isMultisig && (
          <RoundButton
            icon={<PlusIcon stroke="currentcolor" />}
            label="Buy Tez"
            onClick={openBuyTez}
          />
        )}
        <RoundButton
          icon={<BakerIcon className="block-6 inline-6" stroke="currentcolor" />}
          label="Delegate"
          onClick={() => openWith(<DelegateNoticeModal account={account} />)}
        />
      </div>
      {isMultisig && <MultisigApprovers signers={account.signers} />}
      <AssetsPanel account={account} nfts={nfts} tokens={tokens} />
    </div>
  );
};
