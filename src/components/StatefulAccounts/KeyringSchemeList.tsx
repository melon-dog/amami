import { type Keyring } from "@amami/pq-crypto";

import { type KeyringListAction } from "./keyringActions";
import { KeyringNamedKeyRow } from "./KeyringNamedKeyRow";
import { KeyringSchemeRow } from "./KeyringSchemeRow";
import { KEYRING_SCHEME_OPTIONS } from "./schemeOptions";

export const KeyringSchemeList = ({
  keyring,
  disabled,
  onAction,
}: {
  keyring: Keyring;
  disabled: boolean;
  onAction: (action: KeyringListAction) => void;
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
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-3" data-testid="keyring-scheme-list">
        {rows.map(({ option, entry }) => (
          <KeyringSchemeRow
            disabled={disabled}
            entry={entry}
            key={option.value}
            label={option.label}
            onAction={onAction}
            recommended={option.recommended}
            value={option.value}
          />
        ))}
      </div>
      {otherKeys.length > 0 && (
        <div className="flex flex-col gap-3" data-testid="keyring-other-keys">
          <h3 className="m-0 text-sm font-semibold text-gray-200">
            Other keys
          </h3>
          {otherKeys.map(entry => (
            <KeyringNamedKeyRow
              disabled={disabled}
              entry={entry}
              key={entry.name}
              onAction={onAction}
            />
          ))}
        </div>
      )}
      <KeyringNamedKeyRow
        disabled={disabled}
        entry={rescueEntry}
        isRescue
        onAction={onAction}
      />
    </div>
  );
};
