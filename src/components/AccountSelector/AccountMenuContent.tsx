import { type Account } from "@amami/core";
import { Menu, cn } from "@amami/components";

import { CheckIcon } from "../../assets/icons/CheckIcon";
import { AccountListRow } from "./AccountListRow";

export const ACCOUNT_MENU_CONTENT_CLASSES = "max-block-60 max-inline-80 min-inline-64 overflow-y-auto";

export const AccountMenuContent = ({
  accounts,
  className,
  emptyLabel = "No accounts available",
  hideBalance,
  onSelect,
  selectedPkh,
}: {
  accounts: Account[];
  className?: string;
  emptyLabel?: string;
  hideBalance?: boolean;
  onSelect: (account: Account) => void;
  selectedPkh?: string | null;
}) => (
  <Menu.Content className={cn(ACCOUNT_MENU_CONTENT_CLASSES, className)}>
    {accounts.length === 0 ? (
      <p className="px-2.5 py-1.5 text-xs text-text-muted select-none">{emptyLabel}</p>
    ) : (
      accounts.map(account => {
        const isSelected = selectedPkh === account.address.pkh;

        return (
          <Menu.Item
            aria-current={isSelected ? "true" : undefined}
            aria-label={account.label}
            className={cn("min-block-8", isSelected && "bg-surface-raised")}
            data-selected={isSelected ? "" : undefined}
            data-testid={`account-option-${account.address.pkh}`}
            key={account.address.pkh}
            onClick={() => onSelect(account)}
            value={account.address.pkh}
          >
            <AccountListRow
              address={account.address}
              hideBalance={hideBalance}
              selected={isSelected}
            />
            {isSelected && (
              <CheckIcon
                className="shrink-0 text-primary block-4 inline-4"
                stroke="currentColor"
              />
            )}
          </Menu.Item>
        );
      })
    )}
  </Menu.Content>
);
