import { type AccountKeyScheme } from "@amami/pq-crypto";

export type KeyringListAction =
  | { type: "add"; scheme: AccountKeyScheme }
  | { type: "remove"; keyName: string }
  | { type: "setDefault"; keyName: string }
  | { type: "rotateRescue" };
