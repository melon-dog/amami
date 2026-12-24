import { SecretRow } from "./SecretRow";
import {
  type WalletSecretEntry,
  type WalletSecretGroup,
} from "./useWalletSecrets";

const GROUP_ORDER: WalletSecretGroup[] = [
  "Seed phrases",
  "Secret keys",
  "Keyring keys",
  "Pending",
];

export const WalletSecretsList = ({
  entries,
  password,
}: {
  entries: WalletSecretEntry[];
  password: string;
}) => {
  const groups = GROUP_ORDER.map(group => ({
    group,
    items: entries.filter(entry => entry.group === group),
  })).filter(({ items }) => items.length > 0);

  if (groups.length === 0) {
    return (
      <p className="text-sm text-text-muted" data-testid="wallet-secrets-empty">
        This wallet has no stored secrets.
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      {groups.map(({ group, items }) => (
        <section key={group}>
          <h3 className="
            mbe-2 text-xs font-semibold tracking-[0.08em] text-text-subtle
            uppercase
          ">
            {group}
          </h3>
          <div className="flex flex-col">
            {items.map(entry => (
              <SecretRow entry={entry} key={entry.id} password={password} />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
};
