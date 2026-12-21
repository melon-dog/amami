import { type Keyring } from "@amami/pq-crypto";

import { type KeyringListAction } from "./keyringActions";
import { KeyringNamedKeyRow } from "./KeyringNamedKeyRow";
import { KeyringSchemeRow } from "./KeyringSchemeRow";
import { KeyringSectionHeader } from "./KeyringSectionHeader";
import { KEYRING_SCHEME_OPTIONS } from "./schemeOptions";

export const KeyringSchemeList = ({
  keyring,
  disabled,
  onAction,
  onRecoverRescue,
}: {
  keyring: Keyring;
  disabled: boolean;
  onAction: (action: KeyringListAction) => void;
  onRecoverRescue?: () => void;
}) => {
  const defaultEntry = keyring.keys.find(key => key.name === "default");
  const rescueEntry = keyring.keys.find(key => key.name === "rescue_key");
  const rows = KEYRING_SCHEME_OPTIONS.map(option => {
    const entry =
      defaultEntry?.scheme === option.value
        ? defaultEntry
        : keyring.keys.find(
            key => key.name === option.value && key.scheme === option.value
          );
    return { option, entry };
  });
  const usedNames = new Set<string>(["default", "rescue_key"]);
  for (const row of rows) {
    if (row.entry) {
      usedNames.add(row.entry.name);
    }
  }
  const otherKeys = keyring.keys.filter(key => !usedNames.has(key.name));

  return (
    <div className="flex flex-col gap-5">
      <section
        aria-labelledby="signing-keys-heading"
        className="flex flex-col gap-3"
      >
        <KeyringSectionHeader id="signing-keys-heading" title="Signing keys" />
        <div className="flex flex-col gap-3 ps-3">
          <div className="flex flex-col" data-testid="keyring-scheme-list">
            {rows.map(({ option, entry }) => (
              <KeyringSchemeRow
                disabled={disabled}
                entry={entry}
                key={option.value}
                label={option.label}
                onAction={onAction}
                value={option.value}
              />
            ))}
          </div>
          {otherKeys.length > 0 && (
            <div className="flex flex-col gap-3" data-testid="keyring-other-keys">
              <h4 className="m-0 text-xs font-semibold text-gray-400">
                Other keys
              </h4>
              <div className="flex flex-col">
                {otherKeys.map(entry => (
                  <KeyringNamedKeyRow
                    disabled={disabled}
                    entry={entry}
                    key={entry.name}
                    onAction={onAction}
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      </section>
      <section
        aria-labelledby="rescue-key-heading"
        className="flex flex-col gap-3"
      >
        <KeyringSectionHeader
          description="Never signs operations and cannot be removed. Rotate it to replace the rescue key."
          id="rescue-key-heading"
          title="Rescue key"
        />
        <div className="ps-3">
          <KeyringNamedKeyRow
            disabled={disabled}
            entry={rescueEntry}
            isRescue
            onAction={onAction}
            onRecoverRescue={onRecoverRescue}
          />
        </div>
      </section>
    </div>
  );
};
