import { Button, Spinner } from "@amami/components";
import { generateHash } from "@amami/tezos";
import { useEffect, useState } from "react";

import { KeyIcon } from "../../../assets/icons";
import { type DerivedTzaAccountMaterial } from "../../StatefulAccounts/deriveTzaMaterial";
import { useDeriveTzaAccountMaterial } from "../../StatefulAccounts/useDeriveTzaAccountMaterial";
import { ModalContentWrapper } from "../ModalContentWrapper";
import { type OnboardingStep } from "../OnboardingStep";

/**
 * Derives the `tza` keyring from the freshly created seed and shows it before
 * the master password is set.
 */
export const DeriveTzaAccount = ({
  account,
  goToStep,
}: {
  account: { mnemonic: string; label: string };
  goToStep: (step: OnboardingStep) => void;
}) => {
  const deriveMaterial = useDeriveTzaAccountMaterial();
  const [seedFingerPrint] = useState(() => generateHash());
  const [material, setMaterial] = useState<DerivedTzaAccountMaterial>();
  const [error, setError] = useState<string>();

  useEffect(() => {
    let cancelled = false;
    // The keygen is CPU-bound: let the step paint before it blocks the main
    // thread, so the loading state is visible instead of a frozen click.
    const timeout = setTimeout(() => {
      try {
        const result = deriveMaterial({
          mnemonic: account.mnemonic,
          seedFingerPrint,
        });
        if (!cancelled) {
          setMaterial(result);
        }
      } catch (deriveError) {
        if (!cancelled) {
          setError(
            deriveError instanceof Error
              ? deriveError.message
              : String(deriveError)
          );
        }
      }
    }, 0);

    return () => {
      cancelled = true;
      clearTimeout(timeout);
    };
  }, [account.mnemonic, deriveMaterial, seedFingerPrint]);

  return (
    <ModalContentWrapper
      icon={<KeyIcon className="block-6 inline-6" />}
      subtitle="Your post-quantum keyring is derived from the seed phrase you just saved."
      title="Post-quantum account"
    >
      <div className="flex flex-col gap-4 inline-full">
        {error !== undefined && (
          <p className="text-sm text-danger-light" data-testid="derive-tza-error">
            {error}
          </p>
        )}
        {material === undefined && error === undefined && (
          <div
            className="flex items-center gap-3"
            data-testid="derive-tza-loading"
          >
            <Spinner className="text-primary block-5 inline-5" />
            <p className="text-sm text-text-muted">Deriving your keyring…</p>
          </div>
        )}
        {material !== undefined && (
          <>
            <div>
              <p className="mbe-1 text-xs text-text-subtle">
                Counterfactual tza address
              </p>
              <p
                className="
                  rounded-md border border-border-strong bg-surface-raised p-3 font-mono
                  text-xs break-all
                "
                data-testid="derive-tza-address"
              >
                {material.address}
              </p>
            </div>
            <div className="flex flex-col gap-2">
              {material.keys.map(key => (
                <div
                  className="
                    flex items-center justify-between gap-3 rounded-md border
                    border-border px-3 py-2
                  "
                  data-testid={`derive-tza-key-${key.name}`}
                  key={key.name}
                >
                  <span className="text-sm font-semibold">{key.name}</span>
                  <span className="font-mono text-xs text-text-subtle">
                    {key.scheme} · {key.publicKey.slice(0, 10)}…
                  </span>
                </div>
              ))}
            </div>
            <p className="text-sm text-text-muted">
              These keys come from your seed phrase, so restoring it recovers
              the account. It stays pending until it is funded and initialized.
            </p>
            <Button
              className="inline-full"
              data-testid="derive-tza-continue"
              onClick={() =>
                goToStep({
                  type: "masterPassword",
                  account: {
                    type: "generated_tza",
                    mnemonic: account.mnemonic,
                    label: account.label,
                    keys: material.keys,
                    salt: material.salt,
                    accountIndex: material.accountIndex,
                    derivationPath: material.derivationPath,
                    derivationPathTemplate: material.derivationPathTemplate,
                    seedFingerPrint,
                  },
                })
              }
              size="lg"
            >
              Continue
            </Button>
          </>
        )}
      </div>
    </ModalContentWrapper>
  );
};
