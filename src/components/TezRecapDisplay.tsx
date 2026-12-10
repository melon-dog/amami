import { formatUsdAmount, prettyTezAmount } from "@amami/tezos";

import type { BigNumber } from "bignumber.js";

export const TezRecapDisplay = (props: {
  balance: BigNumber | number | string;
  dollarBalance: BigNumber | undefined;
  center?: boolean;
}) => (
  <div style={{ textAlign: props.center ? "center" : "initial" }}>
    <h2 className="text-base font-semibold">{prettyTezAmount(props.balance)}</h2>
    {props.dollarBalance !== undefined && (
      <p className="mbs-1.5 text-sm text-gray-400">{formatUsdAmount(props.dollarBalance)}</p>
    )}
  </div>
);
