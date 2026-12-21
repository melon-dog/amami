export type UnrecoverableKeyKind = "random" | "specific";

/** Single source of the warnings shown when a key cannot be re-derived. */
export const KEY_SOURCE_WARNINGS: Record<UnrecoverableKeyKind, string> = {
  random:
    "This key is generated randomly and cannot be recovered from your seed. After the operation completes, write it down on paper or download an Amami backup - you can find it in Manage keyring or Settings → Inspect wallet secrets.",
  specific:
    "Keep this key safe: it cannot be recovered from your seed, and reusing it in several addresses links them publicly.",
};

export const KeySourceWarning = ({ kind }: { kind: UnrecoverableKeyKind }) => (
  <p className="m-0 text-xs text-orange-light" data-testid="key-source-warning">
    {KEY_SOURCE_WARNINGS[kind]}
  </p>
);
