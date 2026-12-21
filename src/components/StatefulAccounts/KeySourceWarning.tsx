/** Single source of the warning shown when a new key cannot be re-derived. */
export const UNRECOVERABLE_KEY_WARNING =
  "Stop if you don't know what you are doing: this key cannot be recovered from your seed. Back it up somewhere safe.";

export const KeySourceWarning = () => (
  <p className="m-0 text-xs text-orange-light" data-testid="key-source-warning">
    {UNRECOVERABLE_KEY_WARNING}
  </p>
);
