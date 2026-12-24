import { prettyTezAmount } from "@amami/tezos";

import { type BigNumber } from "bignumber.js";

import { TezIcon } from "../../assets/icons";
import { PrettyNumber } from "../PrettyNumber";

export const TezTile = ({
  mutezAmount,
  compact = false,
}: {
  mutezAmount: string | number | BigNumber;
  compact?: boolean;
}) => (
  <div
    className={
      compact
        ? "flex items-center"
        : "flex items-center rounded-sm bg-surface-raised p-3.75 block-15"
    }
  >
    <TezIcon className={compact ? "me-2" : "me-3"} />
    <div className="flex items-end">
      <PrettyNumber number={prettyTezAmount(mutezAmount)} />
    </div>
  </div>
);
