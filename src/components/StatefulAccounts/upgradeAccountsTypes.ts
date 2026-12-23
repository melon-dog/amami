export type UpgradeAccountResult = {
  status: "done" | "failed" | "partial";
  error?: string;
};

export type UpgradeAccountsResults = Record<
  string,
  UpgradeAccountResult | undefined
>;

export type UpgradeStepStatus =
  | "waiting"
  | "preparing"
  | "ready"
  | "upgrading"
  | "done"
  | "failed"
  | "partial";
