import { prettyTezAmount } from "@amami/tezos";

import { type BigNumber } from "bignumber.js";

import { TezIcon } from "../../assets/icons";
import { PrettyNumber } from "../PrettyNumber";

export const TezTile = ({ mutezAmount }: { mutezAmount: string | number | BigNumber }) => (
  <div className="flex items-center rounded-sm bg-gray-800 p-3.75 block-15">
    <TezIcon className="me-3" />
    <div className="flex items-end">
      <PrettyNumber number={prettyTezAmount(mutezAmount)} />
    </div>
  </div>
);
