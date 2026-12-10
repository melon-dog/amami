import { cn } from "@amami/components";
import {
  type FA12TokenBalance,
  type FA2TokenBalance,
  tokenPrettyAmount,
} from "@amami/core";
import { parseContractPkh } from "@amami/tezos";

import { TokenNameWithIcon } from "./TokenNameWithIcon";
import { TokenIcon } from "../../assets/icons";
import { AddressPill } from "../AddressPill/AddressPill";
import { SendButton } from "../SendButton";

export const AccountTokenRow = ({
  isLast,
  onSend,
  token,
}: {
  isLast: boolean;
  onSend: () => void;
  token: FA12TokenBalance | FA2TokenBalance;
}) => (
  <div
    className={cn(
      `
        grid grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)_minmax(0,0.8fr)_auto]
        items-center gap-4 border-be py-4
        @max-[48rem]:grid-cols-[minmax(0,1fr)_auto]
        @max-[48rem]:gap-x-3 @max-[48rem]:gap-y-2
      `,
      isLast ? "border-transparent" : "border-gray-700"
    )}
    data-testid="token-tile"
    role="listitem"
  >
    <div className="
      flex min-inline-0 items-center
      @max-[48rem]:col-start-1 @max-[48rem]:row-start-1
    ">
      <TokenIcon
        className="inline-block inline-9.5 shrink-0"
        contract={token.contract}
      />
      <h2 className="ms-4 min-inline-0 flex-1 text-sm font-semibold">
        <TokenNameWithIcon data-testid="token-name" token={token} />
      </h2>
    </div>
    <div className="
      min-inline-0 overflow-hidden
      @max-[48rem]:col-start-1 @max-[48rem]:row-start-2
    ">
      <AddressPill address={parseContractPkh(token.contract)} className="inline-full" />
    </div>
    <h2
      className="
        min-inline-0 font-mono text-sm font-semibold text-end
        @max-[48rem]:col-start-2 @max-[48rem]:row-start-1
      "
      data-testid="token-balance"
    >
      {tokenPrettyAmount(token.balance, token, { showSymbol: false })}
    </h2>
    <div className="
      flex justify-end
      @max-[48rem]:col-start-2 @max-[48rem]:row-start-2
    ">
      <SendButton className="min-inline-0!" onClick={onSend} />
    </div>
  </div>
);
