import { Button, useDynamicModalActions } from "@amami/components";
import { type Account, type ImplicitAccount } from "@amami/core";
import {
  useAccountDelegate,
  useGetAccountStakedBalance,
  useSelectedNetwork,
} from "@amami/state";
import { prettyTezAmount } from "@amami/tezos";

import { PendingUnstakeRequests } from "./PendingUnstakeRequests/PendingUnstakeRequests";
import { ExternalLinkIcon, PenIcon, XMarkIcon } from "../../../assets/icons";
import { AddressPill } from "../../AddressPill/AddressPill";
import { DetailRow } from "../../DetailRow";
import { ExternalLink } from "../../ExternalLink";
import { RoundStatusDot } from "../../RoundStatusDot";
import { NoticeModal as DelegateNoticeModal } from "../../SendFlow/Delegation/NoticeModal";
import { NoticeModal as StakeNoticeModal } from "../../SendFlow/Stake/NoticeModal";
import { FormPage as UndelegationFormPage } from "../../SendFlow/Undelegation/FormPage";
import { NoticeModal as UnstakeNoticeModal } from "../../SendFlow/Unstake/NoticeModal";

export const EarnTab = ({ account }: { account: Account }) => {
  const { openWith } = useDynamicModalActions();
  const network = useSelectedNetwork();
  const pkh = account.address.pkh;
  const delegate = useAccountDelegate(pkh);
  const stakedBalance = useGetAccountStakedBalance(pkh);

  return (
    <div>
      <DetailRow
        data-testid="staked-balance"
        label="Staked:"
        value={<span className="font-mono">{prettyTezAmount(stakedBalance)}</span>}
      />
      <DetailRow
        data-testid="delegation-status"
        label="Delegation:"
        value={
          delegate ? (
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
          )
        }
      />
      <DetailRow
        className="border-transparent"
        label="Baker:"
        value={
          delegate ? (
            <>
              <AddressPill address={delegate} data-testid="current-baker" />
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
          )
        }
      />
      <div className="mbs-4 flex gap-2">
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
