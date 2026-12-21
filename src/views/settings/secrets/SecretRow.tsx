import { Button, Popover } from "@amami/components";
import { decrypt } from "@amami/crypto";
import { useEffect, useRef, useState } from "react";

import { HoverReveal } from "../../../components/HoverReveal";
import { Tooltip } from "../../../components/ui/tooltip";
import { CopiedNotice } from "../../../components/CopiedNotice";
import { type WalletSecretEntry } from "./useWalletSecrets";

const HIDE_DELAY_MS = 30_000;
const COPIED_DELAY_MS = 1_000;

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
  const [isRevealing, setIsRevealing] = useState(false);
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
    setIsRevealing(true);
    try {
      const value = await decrypt(entry.encrypted, password);
      setError(undefined);
      setRevealed(value);
      schedule(() => setRevealed(undefined), HIDE_DELAY_MS);
    } catch (revealError) {
      setError(messageOf(revealError));
    } finally {
      setIsRevealing(false);
    }
  };

  const onCopy = async () => {
    if (!revealed) {
      return;
    }
    try {
      await navigator.clipboard.writeText(revealed);
      setError(undefined);
      setCopied(true);
      schedule(() => setCopied(false), COPIED_DELAY_MS);
    } catch (copyError) {
      setError(messageOf(copyError));
    }
  };

  return (
    <div
      className="flex flex-col gap-1 border-be border-gray-800 pbs-3 pbe-3"
      data-testid={`secret-${entry.id}`}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="min-inline-0">
          <p className="
            m-0 flex items-center gap-2 truncate text-sm text-gray-100
          ">
            {entry.label}
            {entry.derivedFromSeed && (
              <Tooltip
                content="This secret is derived from your seed phrase, so you can recover it from your seed. You don't need to write it down."
                contentProps={{
                  style: { whiteSpace: "normal", maxWidth: "16rem" },
                }}
              >
                <span
                  className="
                    shrink-0 rounded-sm border border-green/40 px-1 text-xs
                    tracking-wide text-green-light uppercase
                  "
                  data-testid={`secret-derived-${entry.id}`}
                  tabIndex={0}
                >
                  Derived from seed
                </span>
              </Tooltip>
            )}
          </p>
          {entry.detail && (
            <p className="m-0 truncate font-mono text-xs text-gray-450">
              {entry.detail}
            </p>
          )}
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <Button
            disabled={isRevealing}
            loading={isRevealing}
            loadingText="Revealing…"
            onClick={onReveal}
            size="xs"
            type="button"
            variant="ghost"
          >
            {revealed ? "Hide" : "Reveal"}
          </Button>
        </div>
      </div>
      {revealed && (
        <Popover.Root
          onOpenChange={({ open }) => {
            if (!open) {
              setCopied(false);
            }
          }}
          open={copied}
          positioning={{ placement: "bottom" }}
        >
          <button
            aria-expanded={copied}
            aria-label="Copy secret"
            className="
              m-0 cursor-pointer border-0 bg-transparent p-0 text-start
              font-mono text-xs break-all text-gray-300
            "
            data-testid={`secret-value-${entry.id}`}
            onClick={onCopy}
            type="button"
          >
            <HoverReveal>{revealed}</HoverReveal>
          </button>
          <Popover.Positioner>
            <CopiedNotice />
          </Popover.Positioner>
        </Popover.Root>
      )}
      {error && (
        <p className="m-0 text-xs text-orange-light" data-testid={`secret-error-${entry.id}`}>
          {error}
        </p>
      )}
    </div>
  );
};
