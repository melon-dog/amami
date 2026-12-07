import { type RawPkh } from "@amami/tezos";

export type Delegate = {
  address: RawPkh;
  name: string;
  stakingBalance: number;
};
