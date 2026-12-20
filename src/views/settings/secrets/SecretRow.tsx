import { Button } from "@amami/components";
import { decrypt } from "@amami/crypto";
import { useEffect, useRef, useState } from "react";

import { type WalletSecretEntry } from "./useWalletSecrets";

const HIDE_DELAY_MS = 30_000;
const COPIED_DELAY_MS = 2_000;

const messageOf = (error: unknown): string =>
  error instanceof Error ? error.message : String(error);

export const SecretRow = ({
  entry,
  password,
}: {
  entry: WalletSecretEntry;
  password: string;
}) => {
  const [revealed, setRevealed] = useState<string>();
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string>();
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);

  useEffect(
    () => () => {
      timers.current.forEach(clearTimeout);
    },
    []
  );

  const schedule = (callback: () => void, delay: number) => {
    timers.current.push(setTimeout(callback, delay));
  };

  const onReveal = async () => {
    if (revealed) {
      setRevealed(undefined);
      return;
    }
    try {
      const value = await decrypt(entry.encrypted, password);
      setError(undefined);
      setRevealed(value);
      schedule(() => setRevealed(undefined), HIDE_DELAY_MS);
    } catch (revealError) {
      setError(messageOf(revealError));
    }
  };

  const onCopy = async () => {
    try {
      const value = await decrypt(entry.encrypted, password);
      await navigator.clipboard.writeText(value);
      setError(undefined);
      setCopied(true);
      schedule(() => setCopied(false), COPIED_DELAY_MS);
    } catch (copyError) {
      setError(messageOf(copyError));
    }
  };

  return (
    <div
      className="flex flex-col gap-1 border-be border-gray-800 pbe-3"
      data-testid={`secret-${entry.id}`}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="min-inline-0">
          <p className="m-0 truncate text-sm text-gray-100">{entry.label}</p>
          {entry.detail && (
            <p className="m-0 truncate font-mono text-xs text-gray-450">
              {entry.detail}
            </p>
          )}
        </div>
        <div className="flex shrink-0 gap-1">
          <Button onClick={onReveal} size="xs" type="button" variant="ghost">
            {revealed ? "Hide" : "Reveal"}
          </Button>
          <Button onClick={onCopy} size="xs" type="button" variant="ghost">
            {copied ? "Copied" : "Copy"}
          </Button>
        </div>
      </div>
      {revealed && (
        <p
          className="m-0 font-mono text-xs break-all text-gray-300"
          data-testid={`secret-value-${entry.id}`}
        >
          {revealed}
        </p>
      )}
      {error && (
        <p className="m-0 text-xs text-orange-light" data-testid={`secret-error-${entry.id}`}>
          {error}
        </p>
      )}
    </div>
  );
};
