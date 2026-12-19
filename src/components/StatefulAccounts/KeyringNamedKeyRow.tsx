import { Button } from "@amami/components";
import { type KeyringEntry } from "@amami/pq-crypto";

import { CopyableText } from "../CopyableText";
import { truncateHash } from "../HashText";
import { KeyringBadge } from "./KeyringBadge";
import { type KeyringListAction } from "./keyringActions";

export const KeyringNamedKeyRow = ({
  entry,
  isRescue = false,
  disabled,
  onAction,
}: {
  entry?: KeyringEntry;
  isRescue?: boolean;
  disabled: boolean;
  onAction: (action: KeyringListAction) => void;
}) => {
  if (!entry) {
    return null;
  }
  return (
    <div
      className="rounded-md border border-gray-700 bg-gray-800/60 p-3"
      data-testid={isRescue ? "keyring-key-rescue_key" : `keyring-key-${entry.name}`}
    >
      <div className="flex items-center justify-between gap-2">
        <p className="m-0 text-sm font-semibold text-gray-100">
          {isRescue ? "rescue_key (slh-dsa-sha2-128s)" : entry.name}
          {isRescue && <KeyringBadge>rescue</KeyringBadge>}
        </p>
        <div className="flex gap-2">
          {isRescue ? (
            <Button
              data-testid="rotate-rescue-key"
              disabled={disabled}
              onClick={() => onAction({ type: "rotateRescue" })}
              size="xs"
              type="button"
              variant="outline"
            >
              Rotate rescue key
            </Button>
          ) : (
            <>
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
            </>
          )}
        </div>
      </div>
      <p className="mbs-1 mbe-0 text-xs text-gray-400">{entry.scheme}</p>
      <CopyableText
        className="mbs-2 inline-full"
        copyAriaLabel={`Copy public key of ${entry.name}`}
        copyValue={entry.publicKey}
        displayText={truncateHash(entry.publicKey)}
        textClassName="flex-1 truncate font-mono text-xs min-inline-0"
        title={entry.publicKey}
      />
    </div>
  );
};
