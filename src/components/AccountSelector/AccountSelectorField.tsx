import { type Account } from "@amami/core";
import { useFieldContext } from "@amami/components";

import { type FieldValues, type Path, useController } from "react-hook-form";

import { AccountSelector, type AccountSelectorProps } from "./AccountSelector";

export type AccountSelectorFieldProps = Omit<
  AccountSelectorProps,
  "label" | "labelSize" | "onBlur" | "onChange" | "value"
> & {
  accounts: Account[];
  inputName: string;
  label: string;
  labelSize?: "default" | "sm";
  onUpdate?: (pkh: string) => void;
  requiredMessage?: string;
  validate?: (value: string) => boolean | string | undefined;
};

/** react-hook-form adapter for {@link AccountSelector}. */
export const AccountSelectorField = ({
  accounts,
  inputName,
  label,
  labelSize,
  onUpdate,
  requiredMessage = "Select an account",
  validate,
  testId,
  ...selectorProps
}: AccountSelectorFieldProps) => {
  const { field } = useController({
    name: inputName as Path<FieldValues>,
    rules: {
      required: requiredMessage,
      validate: validate ? value => validate(value as string) : undefined,
    },
  });
  const fieldContext = useFieldContext();
  const value = field.value as string | undefined;

  return (
    <>
      <AccountSelector
        {...selectorProps}
        accounts={accounts}
        label={label}
        labelSize={labelSize}
        onBlur={field.onBlur}
        onChange={pkh => {
          field.onChange(pkh);
          void onUpdate?.(pkh);
        }}
        testId={testId ?? `account-selector-${inputName}`}
        value={value ?? undefined}
      />
      <input
        aria-describedby={fieldContext?.invalid ? fieldContext.errorId : undefined}
        aria-invalid={fieldContext?.invalid || undefined}
        data-testid={`account-selector-input-${inputName}`}
        name={field.name}
        onBlur={field.onBlur}
        onChange={field.onChange}
        ref={field.ref}
        type="hidden"
        value={value ?? ""}
      />
    </>
  );
};
