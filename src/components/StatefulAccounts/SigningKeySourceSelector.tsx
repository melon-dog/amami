import { Button, Field, Input } from "@amami/components";
import { type AccountKeyScheme } from "@amami/pq-crypto";
import { type KeyringSecretEntry } from "@amami/tezos";
import { useRef, useState } from "react";

import { FormErrorMessage } from "../FormErrorMessage";
import { isPqScheme, parseSigningKey } from "./parseSigningKey";

export type SigningKeySource = "seed" | "random" | "specific";

export type SpecificSigningKeyState = {
  key?: KeyringSecretEntry;
  error?: string;
};

/**
 * Source of a new keyring signing key: derived from the seed when the scheme
 * has a standard derivation, random, or a specific private key.
 */
export const SigningKeySourceSelector = ({
  scheme,
  hasSeed,
  value,
  onChange,
  specificKey,
  onSpecificKeyChange,
}: {
  scheme: AccountKeyScheme;
  hasSeed: boolean;
  value: SigningKeySource;
  onChange: (source: SigningKeySource) => void;
  specificKey: SpecificSigningKeyState;
  onSpecificKeyChange: (state: SpecificSigningKeyState) => void;
}) => {
  const [input, setInput] = useState("");
  const requestRef = useRef(0);
  const canDerive = isPqScheme(scheme) && hasSeed;
  const selected = value === "seed" && !canDerive ? "random" : value;

  const options: Array<{
    value: SigningKeySource;
    title: string;
    description: string;
  }> = [
    ...(canDerive
      ? [
          {
            value: "seed" as const,
            title: "Seed",
            description:
              "Derives a new key from your seed phrase at the next unused index, so you can recover it from your mnemonic later.",
          },
        ]
      : []),
    {
      value: "random",
      title: "Random",
      description:
        "Generates a brand-new key. It cannot be re-derived, so you must back it up separately.",
    },
    {
      value: "specific",
      title: "Specific",
      description: "Uses a private key you already hold for this scheme.",
    },
  ];
  const description = options.find(option => option.value === selected)!
    .description;

  const update = async (next: string) => {
    setInput(next);
    const requestId = ++requestRef.current;
    if (next.trim() === "") {
      onSpecificKeyChange({});
      return;
    }
    try {
      const key = await parseSigningKey(scheme, next);
      if (requestId === requestRef.current) {
        onSpecificKeyChange({ key });
      }
    } catch (error) {
      if (requestId === requestRef.current) {
        onSpecificKeyChange({
          error: error instanceof Error ? error.message : String(error),
        });
      }
    }
  };

  return (
    <div className="flex flex-col gap-3">
      <p className="m-0 text-xs font-semibold text-gray-300">Signing key</p>
      <div aria-label="Signing key source" className="flex gap-2" role="group">
        {options.map(option => (
          <Button
            aria-pressed={selected === option.value}
            className="flex-1"
            data-testid={`signing-key-source-${option.value}`}
            key={option.value}
            onClick={() => onChange(option.value)}
            size="sm"
            type="button"
            variant={selected === option.value ? "primary" : "secondary"}
          >
            {option.title}
          </Button>
        ))}
      </div>
      <p className="m-0 text-xs text-gray-400">{description}</p>
      {selected !== "seed" && (
        <p
          className="m-0 text-xs text-orange-light"
          data-testid="signing-key-warning"
        >
          Stop if you don't know what you are doing: this key cannot be
          recovered from your seed. Back it up somewhere safe.
        </p>
      )}
      {selected === "specific" && (
        <Field.Root invalid={!!specificKey.error}>
          <Input
            autoComplete="off"
            data-testid="specific-signing-key-input"
            onChange={event => void update(event.target.value)}
            placeholder="Private key"
            type="password"
            value={input}
          />
          {specificKey.error ? (
            <FormErrorMessage>{specificKey.error}</FormErrorMessage>
          ) : (
            <p className="mbs-1 text-xs text-gray-450">
              The key is stored encrypted on this device.
            </p>
          )}
        </Field.Root>
      )}
    </div>
  );
};
