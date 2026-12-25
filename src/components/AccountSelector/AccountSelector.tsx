import { type Account } from "@amami/core";
import { Field, Menu, Spinner, cn, useFieldContext } from "@amami/components";
import { parsePkh } from "@amami/tezos";

import { useId, useState } from "react";

import { ChevronDownIcon, ChevronUpIcon } from "../../assets/icons";
import { AccountListRow } from "./AccountListRow";
import { AccountMenuContent } from "./AccountMenuContent";

export type AccountSelectorProps = {
  accounts: Account[];
  value?: string | null;
  onChange: (pkh: string) => void;
  onBlur?: () => void;
  label?: string;
  labelSize?: "default" | "sm";
  "aria-label"?: string;
  placeholder?: string;
  disabled?: boolean;
  loading?: boolean;
  hideBalance?: boolean;
  testId?: string;
  className?: string;
  triggerClassName?: string;
  menuClassName?: string;
};

/** Standard account picker: form-field trigger + popover menu panel. */
export const AccountSelector = ({
  accounts,
  value,
  onChange,
  onBlur,
  label,
  labelSize,
  "aria-label": ariaLabel,
  placeholder = "Select an account",
  disabled = false,
  loading = false,
  hideBalance = false,
  testId,
  className,
  triggerClassName,
  menuClassName,
}: AccountSelectorProps) => {
  const [open, setOpen] = useState(false);
  const field = useFieldContext();
  const generatedId = useId();
  const controlId = field?.controlId ?? generatedId;
  const selectedAccount = accounts.find(account => account.address.pkh === value);
  const selectedAddress =
    selectedAccount?.address ?? (value ? parsePkh(value) : undefined);

  return (
    <div className={cn("flex flex-col inline-full", className)}>
      {label && (
        <Field.Label htmlFor={controlId} size={labelSize}>
          {label}
        </Field.Label>
      )}
      <Menu.Root
        onOpenChange={details => setOpen(details.open)}
        open={open}
        positioning={{ placement: "bottom-start" }}
      >
        <Menu.Trigger asChild>
          <button
            aria-busy={loading || undefined}
            aria-describedby={field?.invalid ? field.errorId : undefined}
            aria-label={ariaLabel}
            className={cn(
              `
                flex items-center justify-between gap-2 rounded-md border
                border-border-strong bg-surface-raised px-3 text-start text-text
                transition-colors inline-full min-block-12
                hover:border-text-subtle
                focus-visible:border-primary
                disabled:cursor-default disabled:opacity-60
                data-invalid:border-danger
              `,
              triggerClassName
            )}
            data-invalid={field?.invalid ? "" : undefined}
            disabled={disabled || loading}
            data-testid={testId}
            id={controlId}
            onBlur={onBlur}
            type="button"
          >
            {selectedAddress ? (
              <AccountListRow address={selectedAddress} hideBalance={hideBalance} />
            ) : (
              <span className="flex-1 truncate text-sm text-text-subtle">
                {placeholder}
              </span>
            )}
            {loading ? (
              <Spinner className="shrink-0" />
            ) : open ? (
              <ChevronUpIcon
                className="shrink-0 text-text-muted block-4 inline-4"
                stroke="currentColor"
              />
            ) : (
              <ChevronDownIcon
                className="shrink-0 text-text-muted block-4 inline-4"
                data-testid="chevron-icon"
                stroke="currentColor"
              />
            )}
          </button>
        </Menu.Trigger>
        <Menu.Positioner>
          <AccountMenuContent
            accounts={accounts}
            className={menuClassName}
            hideBalance={hideBalance}
            onSelect={account => {
              onChange(account.address.pkh);
              setOpen(false);
            }}
            selectedPkh={value}
          />
        </Menu.Positioner>
      </Menu.Root>
    </div>
  );
};
