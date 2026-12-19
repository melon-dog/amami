import { Button, cn } from "@amami/components";
import {
  type AccountKeyScheme,
  type KeyringEntry,
} from "@amami/pq-crypto";

import { CopyableText } from "../CopyableText";
import { KeyringBadge } from "./KeyringBadge";
import { type KeyringListAction } from "./keyringActions";
import { KeyringTextButton } from "./KeyringTextButton";

export const KeyringSchemeRow = ({
  value,
  label,
  recommended = false,
  entry,
  disabled,
  onAction,
}: {
  value: AccountKeyScheme;
  label: string;
  recommended?: boolean;
  entry?: KeyringEntry;
  disabled: boolean;
  onAction: (action: KeyringListAction) => void;
}) => {
  const isDefault = entry?.name === "default";

  return (
    <div
      className="
        flex flex-col gap-2 border-be border-gray-800 pbs-3 pbe-3
        first:pbs-0
        last:border-transparent
      "
      data-testid={`keyring-scheme-${value}`}
    >
      <div className="flex items-center justify-between gap-2">
        <div className={cn(!entry && "opacity-25")}>
          <p className="m-0 text-xs font-mono font-semibold text-gray-100">
            {label}
            {recommended && (
              <span className="
                ms-2 text-[10px] font-normal tracking-wide text-gray-450 
                uppercase
              ">
                recommended
              </span>
            )}
            {isDefault && <KeyringBadge tone="default">default</KeyringBadge>}
          </p>
        </div>
        {!entry ? (
          <Button
            data-testid={`add-keyring-scheme-${value}`}
            disabled={disabled}
            onClick={() => onAction({ type: "add", scheme: value })}
            size="xs"
            type="button"
            variant="ghost"
          >
            Add
          </Button>
        ) : (
          entry.name !== "default" && (
            <div className="flex items-center gap-1">
              <KeyringTextButton
                data-testid={`set-default-keyring-key-${entry.name}`}
                disabled={disabled}
                onClick={() =>
                  onAction({ type: "setDefault", keyName: entry.name })
                }
                tone="positive"
              >
                Set as default
              </KeyringTextButton>
              <KeyringTextButton
                data-testid={`remove-keyring-key-${entry.name}`}
                disabled={disabled}
                onClick={() => onAction({ type: "remove", keyName: entry.name })}
                tone="destructive"
              >
                Remove
              </KeyringTextButton>
            </div>
          )
        )}
      </div>
      {entry && (
        <CopyableText
          className="inline-full"
          copyAriaLabel={`Copy public key of ${entry.name}`}
          copyValue={entry.publicKey}
          displayText={entry.publicKey}
          textClassName="flex-1 truncate font-mono text-xs min-inline-0"
          title={entry.publicKey}
        />
      )}
    </div>
  );
};
