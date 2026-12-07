import { Button, useDynamicModalActions } from "@amami/components";
import { type Account, type ImplicitAccount } from "@amami/core";
import {
  useAccountDelegate,
  useGetAccountStakedBalance,
  useSelectedNetwork,
} from "@amami/state";
import { prettyTezAmount } from "@amami/tezos";

import { type ComponentProps, type ReactNode } from "react";

import { PendingUnstakeRequests } from "./PendingUnstakeRequests/PendingUnstakeRequests";
import { ExternalLinkIcon, PenIcon, XMarkIcon } from "../../../assets/icons";
import { AddressPill } from "../../AddressPill/AddressPill";
import { ExternalLink } from "../../ExternalLink";
import { NoticeModal as DelegateNoticeModal } from "../../SendFlow/Delegation/NoticeModal";
import { NoticeModal as StakeNoticeModal } from "../../SendFlow/Stake/NoticeModal";
import { FormPage as UndelegationFormPage } from "../../SendFlow/Undelegation/FormPage";
import { NoticeModal as UnstakeNoticeModal } from "../../SendFlow/Unstake/NoticeModal";

const Row = ({
  label,
  value,
  className,
  ...props
}: { label: string; value: ReactNode } & ComponentProps<"div">) => (
  <div
    data-testid={label}
    {...props}
    className={`
      flex items-center p-4 block-12.5
      ${className ?? ""}
    `}
  >
    <div className="flex-1">
      <h2 className="text-sm font-semibold text-gray-400">{label}</h2>
    </div>
    <div className="flex-1">{value}</div>
  </div>
);

const RoundStatusDot = ({ className }: { className?: string }) => (
  <div className={`
    me-1.25 inline-block rounded-[100%] block-2 inline-2
    ${className ?? ""}
  `} />
);

export const EarnTab = ({ account }: { account: Account }) => {
  const { openWith } = useDynamicModalActions();
  const network = useSelectedNetwork();
  const pkh = account.address.pkh;
  const delegate = useAccountDelegate(pkh);
  const stakedBalance = useGetAccountStakedBalance(pkh);

  return (
    <div>
      <Row
        className="
          rounded-t-lg border-be border-gray-700
          odd:bg-gray-800
        "
        data-testid="staked-balance"
        label="Staked:"
        value={prettyTezAmount(stakedBalance)}
      />
      <Row
        className="
          border-be border-gray-700
          odd:bg-gray-800
        "
        data-testid="delegation-status"
        label="Delegation:"
        value={
          <div className="flex justify-between">
            {delegate ? (
              <>
                <div className="flex items-center justify-center">
                  <RoundStatusDot className="bg-green-light" />
                  <p className="text-sm">Active</p>
                </div>
                <Button
                  className="justify-between gap-1! p-0! block-8"
                  data-testid="end-delegation-button"
                  onClick={() =>
                    openWith(
                      <UndelegationFormPage
                        form={{ sender: pkh, baker: delegate.address }}
                        sender={account}
                      />
                    )
                  }
                  size="sm"
                  variant="CTAWithIcon"
                >
                  <p className="inline text-sm">End</p>
                  <XMarkIcon className="stroke-inherit block-3.5 inline-3.5" />
                </Button>
              </>
            ) : (
              <div className="flex items-center justify-center">
                <RoundStatusDot className="bg-orange-light" />
                <p className="text-sm">Inactive</p>
              </div>
            )}
          </div>
        }
      />
      <Row
        className="
          rounded-b-lg
          odd:bg-gray-800
        "
        label="Baker:"
        value={
          <div className="flex justify-between">
            {delegate ? (
              <>
                <div className="flex items-center justify-center">
                  <AddressPill address={delegate} data-testid="current-baker" />
                </div>
                <Button
                  className="justify-between gap-1! p-0! block-8"
                  data-testid="change-delegation-button"
                  onClick={() => openWith(<DelegateNoticeModal account={account} />)}
                  size="sm"
                  variant="CTAWithIcon"
                >
                  <p className="inline text-sm">Edit</p>
                  <PenIcon className="stroke-inherit block-3.5 inline-3.5" />
                </Button>
              </>
            ) : (
              <>
                <div className="flex items-center justify-center">
                  <p className="text-sm text-gray-450">--</p>
                </div>
                <ExternalLink href={`${network.tzktExplorerUrl}/bakers`}>
                  <Button className="p-0" variant="CTAWithIcon">
                    <p className="me-1.75 text-sm">View Bakers</p>
                    <ExternalLinkIcon className="
                      stroke-inherit block-3.5 inline-3.5
                    " />
                  </Button>
                </ExternalLink>
              </>
            )}
          </div>
        }
      />
      <div className="mbs-6 flex justify-between gap-4">
        {delegate ? (
          <>
            <Button
              className="flex-1"
              disabled={!stakedBalance}
              onClick={() => openWith(<UnstakeNoticeModal account={account} />)}
              variant="secondary"
            >
              Unstake
            </Button>
            <Button
              className="flex-1"
              onClick={() => openWith(<StakeNoticeModal account={account} />)}
            >
              Stake
            </Button>
          </>
        ) : (
          <>
            <Button
              className="flex-1"
              onClick={() => openWith(<DelegateNoticeModal account={account} />)}
            >
              Delegate
            </Button>
            <Button className="flex-1" disabled>
              Stake
            </Button>
          </>
        )}
      </div>
      {/* TODO: Handle multisig */}
      <PendingUnstakeRequests className="mbs-6" account={account as ImplicitAccount} />
    </div>
  );
};
