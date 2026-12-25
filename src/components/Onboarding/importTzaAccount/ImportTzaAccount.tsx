import { Button } from "@amami/components";
import { DEFAULT_ADDRESS_LABEL } from "@amami/core";
import {
  useAppDispatch,
  useGetNextAvailableAccountLabels,
} from "@amami/state";
import { generateHash } from "@amami/tezos";
import { useEffect, useState } from "react";

import { KeyIcon } from "../../../assets/icons";
import { recordTzaDerivation } from "../../StatefulAccounts/deriveTzaMaterial";
import { ModalContentWrapper } from "../ModalContentWrapper";
import { type OnboardingStep } from "../OnboardingStep";
import {
  type ScannedTzaAccount,
  TZA_IMPORT_SCAN,
  useScanTzaAccounts,
} from "./useScanTzaAccounts";

/**
 * Finds the tza accounts of a restored seed phrase and imports all of them:
 * initialized accounts keep their on-chain keyring, funded counterfactual
 * ones are imported as pending.
 */
export const ImportTzaAccount = ({
  account,
  goToStep,
}: {
  account: { mnemonic: string; label: string };
  goToStep: (step: OnboardingStep) => void;
}) => {
  const dispatch = useAppDispatch();
  const scan = useScanTzaAccounts();
  const getNextAvailableAccountLabels = useGetNextAvailableAccountLabels();
  const [seedFingerPrint] = useState(() => generateHash());
  const [progress, setProgress] = useState(0);
  const [found, setFound] = useState<ScannedTzaAccount[]>();
  const [error, setError] = useState<string>();
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setProgress(0);
    setFound(undefined);
    setError(undefined);
    scan({
      mnemonic: account.mnemonic,
      onProgress: scanned => {
        if (!cancelled) {
          setProgress(scanned);
        }
      },
    })
      .then(result => {
        if (!cancelled) {
          setFound(result);
        }
      })
      .catch(scanError => {
        if (!cancelled) {
          setError(
            scanError instanceof Error ? scanError.message : String(scanError)
          );
        }
      });
    return () => {
      cancelled = true;
    };
  }, [account.mnemonic, attempt, scan]);

  const onContinue = () => {
    if (!found || found.length === 0) {
      return;
    }
    const labels = getNextAvailableAccountLabels(account.label, found.length, {
      numbered: account.label === DEFAULT_ADDRESS_LABEL,
    });
    for (const entry of found) {
      recordTzaDerivation({
        dispatch,
        seedFingerPrint,
        pkh: entry.address,
        accountIndex: entry.accountIndex,
      });
    }
    goToStep({
      type: "masterPassword",
      account: {
        type: "import_tza",
        mnemonic: account.mnemonic,
        seedFingerPrint,
        accounts: found.map((entry, index) => ({
          ...entry,
          label: labels[index],
        })),
      },
    });
  };

  return (
    <ModalContentWrapper
      icon={<KeyIcon className="block-6 inline-6" />}
      subtitle={`Scans the first ${TZA_IMPORT_SCAN} accounts derived from this seed phrase.`}
      title="Import tza Account"
    >
      <div className="flex flex-col gap-4 inline-full">
        {found === undefined && error === undefined && (
          <p className="text-sm text-text-muted" data-testid="import-tza-progress">
            Scanning account {progress} of {TZA_IMPORT_SCAN}…
          </p>
        )}
        {error !== undefined && (
          <p className="text-sm text-danger-light" data-testid="import-tza-error">
            {error}
          </p>
        )}
        {found !== undefined && found.length === 0 && (
          <>
            <p className="text-sm text-text-muted" data-testid="import-tza-empty">
              No tza accounts found in the first {TZA_IMPORT_SCAN} accounts of
              this seed phrase.
            </p>
            <Button
              className="inline-full"
              onClick={() => setAttempt(current => current + 1)}
              size="lg"
              variant="outline"
            >
              Scan again
            </Button>
          </>
        )}
        {found !== undefined && found.length > 0 && (
          <>
            <div className="flex flex-col gap-2" data-testid="import-tza-found">
              {found.map(entry => (
                <div
                  className="rounded-md border border-border px-3 py-2"
                  key={entry.address}
                >
                  <p className="font-mono text-xs break-all">{entry.address}</p>
                  <p className="text-xs text-text-subtle">
                    {entry.pending
                      ? "Pending initialization"
                      : "Initialized on-chain"}
                  </p>
                </div>
              ))}
            </div>
            <Button
              className="inline-full"
              data-testid="import-tza-continue"
              onClick={onContinue}
              size="lg"
            >
              Import {found.length === 1 ? "account" : `${found.length} accounts`}
            </Button>
          </>
        )}
      </div>
    </ModalContentWrapper>
  );
};
