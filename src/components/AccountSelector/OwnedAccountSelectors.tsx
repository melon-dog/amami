import { useVisibleAccounts, useVisibleImplicitAccounts } from "@amami/state";

import { AccountSelectorField, type AccountSelectorFieldProps } from "./AccountSelectorField";

type OwnedSelectorProps = Omit<AccountSelectorFieldProps, "accounts">;

/** Account selector bound to every visible account (implicit and multisig). */
export const OwnedAccountsSelector = (props: OwnedSelectorProps) => {
  const accounts = useVisibleAccounts();

  return <AccountSelectorField accounts={accounts} {...props} />;
};

/** Account selector bound to visible implicit accounts. */
export const OwnedImplicitAccountsSelector = (props: OwnedSelectorProps) => {
  const accounts = useVisibleImplicitAccounts();

  return <AccountSelectorField accounts={accounts} {...props} />;
};
