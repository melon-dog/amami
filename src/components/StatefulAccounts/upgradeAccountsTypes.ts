export type UpgradeAccountResult = {
  status: "done" | "failed" | "partial";
  error?: string;
};

export type UpgradeAccountsResults = Record<
  string,
  UpgradeAccountResult | undefined
>;

export type UpgradeStepStatus =
  | "pending"
  | "upgrading"
  | "done"
  | "failed"
  | "partial";
