import { type ImplicitAccount } from "@amami/core";
import { Field } from "@amami/components";
import { type RawPkh } from "@amami/tezos";

import { AccountSelector } from "../../../AccountSelector";

export const WizardAccountSelect = ({
  label,
  value,
  accounts,
  onChange,
  testId,
}: {
  label: string;
  value: RawPkh;
  accounts: ImplicitAccount[];
  onChange: (pkh: RawPkh) => void;
  testId: string;
}) => (
  <Field.Root data-testid={testId}>
    <AccountSelector
      accounts={accounts}
      label={label}
      labelSize="sm"
      onChange={pkh => onChange(pkh as RawPkh)}
      testId={`${testId}-trigger`}
      value={value}
    />
  </Field.Root>
);
