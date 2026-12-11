import { formatUsdAmount, prettyTezAmount } from "@amami/tezos";

import type { BigNumber } from "bignumber.js";

export const TezRecapDisplay = (props: {
  balance: BigNumber | number | string;
  dollarBalance: BigNumber | undefined;
  center?: boolean;
  compact?: boolean;
}) => {
  const tezAmount = prettyTezAmount(props.balance);
  const dollarAmount =
    props.dollarBalance !== undefined ? formatUsdAmount(props.dollarBalance) : undefined;

  if (props.compact) {
    return (
      <div className="flex items-baseline gap-2 min-inline-0">
        <h2 className="truncate font-mono text-sm font-semibold">{tezAmount}</h2>
        {dollarAmount && <p className="truncate font-mono text-xs text-gray-400">{dollarAmount}</p>}
      </div>
    );
  }

  return (
    <div style={{ textAlign: props.center ? "center" : "initial" }}>
      <h2 className="font-mono text-base font-semibold">{tezAmount}</h2>
      {dollarAmount && <p className="mbs-1.5 font-mono text-sm text-gray-400">{dollarAmount}</p>}
    </div>
  );
};
