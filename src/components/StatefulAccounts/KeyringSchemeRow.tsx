import { Button } from "@amami/components";
import {
  type AccountKeyScheme,
  type KeyringEntry,
} from "@amami/pq-crypto";

import { CopyableText } from "../CopyableText";
import { truncateHash } from "../HashText";
import { KeyringBadge } from "./KeyringBadge";
import { type KeyringListAction } from "./keyringActions";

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
}) => (
  <div
    className="
      flex flex-col gap-2 rounded-md border border-gray-700 bg-gray-800/60 p-3
    "
    data-testid={`keyring-scheme-${value}`}
  >
    <div className="flex items-center justify-between gap-2">
      <div>
        <p className="m-0 text-sm font-semibold text-gray-100">
          {label}
          {recommended && <KeyringBadge>recommended</KeyringBadge>}
          {entry?.name === "default" && <KeyringBadge>default</KeyringBadge>}
        </p>
        <p className="mbs-1 mbe-0 text-xs text-gray-400">{value}</p>
      </div>
      {!entry ? (
        <Button
          data-testid={`add-keyring-scheme-${value}`}
          disabled={disabled}
          onClick={() => onAction({ type: "add", scheme: value })}
          size="xs"
          type="button"
          variant="outline"
        >
          Add
        </Button>
      ) : (
        entry.name !== "default" && (
          <div className="flex gap-2">
            <Button
              data-testid={`set-default-keyring-key-${entry.name}`}
              disabled={disabled}
              onClick={() =>
                onAction({ type: "setDefault", keyName: entry.name })
              }
              size="xs"
              type="button"
              variant="outline"
            >
              Set as default
            </Button>
            <Button
              data-testid={`remove-keyring-key-${entry.name}`}
              disabled={disabled}
              onClick={() => onAction({ type: "remove", keyName: entry.name })}
              size="xs"
              type="button"
              variant="outline"
            >
              Remove
            </Button>
          </div>
        )
      )}
    </div>
    {entry && (
      <CopyableText
        className="inline-full"
        copyAriaLabel={`Copy public key of ${entry.name}`}
        copyValue={entry.publicKey}
        displayText={truncateHash(entry.publicKey)}
        textClassName="flex-1 truncate font-mono text-xs min-inline-0"
        title={entry.publicKey}
      />
    )}
  </div>
);
