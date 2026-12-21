import { Button } from "@amami/components";
import { type KeyringEntry } from "@amami/pq-crypto";

import { CopyableText } from "../CopyableText";
import { type KeyringListAction } from "./keyringActions";
import { KeyringTextButton } from "./KeyringTextButton";
import { KEYRING_SCHEME_OPTIONS } from "./schemeOptions";

export const KeyringNamedKeyRow = ({
  entry,
  isRescue = false,
  disabled,
  onAction,
  onRecoverRescue,
}: {
  entry?: KeyringEntry;
  isRescue?: boolean;
  disabled: boolean;
  onAction: (action: KeyringListAction) => void;
  onRecoverRescue?: () => void;
}) => {
  if (!entry) {
    return null;
  }

  const algorithmLabel = isRescue
    ? (KEYRING_SCHEME_OPTIONS.find(option => option.value === entry.scheme)
        ?.label ?? entry.scheme)
    : entry.name;

  return (
    <div
      className={
        isRescue
          ? "flex flex-col gap-2"
          : `
            flex flex-col gap-2 border-be border-gray-800 pbs-3 pbe-3
            first:pbs-0
            last:border-transparent
          `
      }
      data-testid={isRescue ? "keyring-key-rescue_key" : `keyring-key-${entry.name}`}
    >
      <div className="flex items-center justify-between gap-2">
        <p className="m-0 font-mono text-xs font-semibold text-gray-100">
          {algorithmLabel}
        </p>
        <div className="flex items-center gap-1">
          {isRescue ? (
            <>
              {onRecoverRescue && (
                <Button
                  data-testid="recover-rescue-key"
                  disabled={disabled}
                  onClick={onRecoverRescue}
                  size="xs"
                  type="button"
                  variant="ghost"
                >
                  Recover from seed
                </Button>
              )}
              <Button
                data-testid="rotate-rescue-key"
                disabled={disabled}
                onClick={() => onAction({ type: "rotateRescue" })}
                size="xs"
                type="button"
                variant="ghost"
              >
                Rotate rescue key
              </Button>
            </>
          ) : (
            <>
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
            </>
          )}
        </div>
      </div>
      {!isRescue && (
        <p className="mbs-1 mbe-0 text-xs text-gray-400">{entry.scheme}</p>
      )}
      <CopyableText
        className={isRescue ? "inline-full" : "mbs-2 inline-full"}
        copyAriaLabel={`Copy public key of ${entry.name}`}
        copyValue={entry.publicKey}
        displayText={entry.publicKey}
        textClassName="flex-1 truncate font-mono text-xs min-inline-0"
        title={entry.publicKey}
      />
    </div>
  );
};
