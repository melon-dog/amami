import { Button } from "@amami/components";
import { type ImplicitAccount } from "@amami/core";
import { truncateMiddle } from "@amami/tezos";

import { CheckmarkIcon } from "../../assets/icons";
import { UpgradeAccountsStepLayout } from "./UpgradeAccountsStepLayout";
import { UpgradeSuccessSecretsNotice } from "./UpgradeSuccessSecretsNotice";
import { KEYRING_BACKUP_NOTICE } from "./keyringBackupNotice";
import type { UpgradeAccountsResults } from "./upgradeAccountsTypes";
import { UPGRADE_SUCCESS_CHECKLIST } from "./upgradeSuccessCopy";
import { useInspectSecrets } from "./useInspectSecrets";

export const UpgradeAccountsResultStep = ({
  accounts,
  results,
  onRetry,
  onDone,
  requiresBackup = true,
}: {
  accounts: ImplicitAccount[];
  results: UpgradeAccountsResults;
  onRetry: (failed: ImplicitAccount[]) => void;
  onDone: () => void;
  requiresBackup?: boolean;
}) => {
  const onInspectSecrets = useInspectSecrets(onDone);
  const done = accounts.filter(
    account => results[account.address.pkh]?.status === "done"
  );
  const failed = accounts.filter(
    account => results[account.address.pkh]?.status === "failed"
  );
  const partial = accounts.filter(
    account => results[account.address.pkh]?.status === "partial"
  );

  return (
    <UpgradeAccountsStepLayout
      footer={
        <div className="flex gap-2 inline-full">
          {partial.length > 0 && (
          <div
            className="flex flex-col gap-2"
            data-testid="upgrade-accounts-partial"
          >
            {partial.map(account => (
              <div
                className="
                  rounded-md border border-warning/50 bg-surface-raised p-3
                "
                key={account.address.pkh}
              >
                <p className="m-0 text-xs text-text">
                  {account.label} ·{" "}
                  <span className="font-mono">
                    {truncateMiddle(account.address.pkh, 13)}
                  </span>
                </p>
                <p className="mbs-1 text-xs text-warning-light">
                  Upgraded, but the tz5 key is not the default:{" "}
                  {results[account.address.pkh]?.error} Open Manage keyring to
                  finish the rotation.
                </p>
              </div>
            ))}
          </div>
        )}
        {failed.length > 0 && (
            <Button
              className="flex-1"
              data-testid="upgrade-accounts-retry"
              onClick={() => onRetry(failed)}
              variant="secondary"
            >
              Retry failed
            </Button>
          )}
          <Button
            className="flex-1"
            data-testid="upgrade-accounts-done"
            onClick={onDone}
          >
            Done
          </Button>
        </div>
      }
    >
      <div className="flex flex-col gap-4 inline-full">
        <p
          className="m-0 text-sm text-text"
          data-testid="upgrade-accounts-summary"
        >
          {done.length} of {accounts.length} accounts upgraded.
          {partial.length > 0
            ? ` ${partial.length} upgraded without setting the post-quantum key as default.`
            : ""}
        </p>
        {partial.length > 0 && (
          <div
            className="flex flex-col gap-2"
            data-testid="upgrade-accounts-partial"
          >
            {partial.map(account => (
              <div
                className="
                  rounded-md border border-warning/50 bg-surface-raised p-3
                "
                key={account.address.pkh}
              >
                <p className="m-0 text-xs text-text">
                  {account.label} ·{" "}
                  <span className="font-mono">
                    {truncateMiddle(account.address.pkh, 13)}
                  </span>
                </p>
                <p className="mbs-1 text-xs text-warning-light">
                  Upgraded, but the tz5 key is not the default:{" "}
                  {results[account.address.pkh]?.error} Open Manage keyring to
                  finish the rotation.
                </p>
              </div>
            ))}
          </div>
        )}
        {failed.length > 0 && (
          <div
            className="flex flex-col gap-2"
            data-testid="upgrade-accounts-failed"
          >
            {failed.map(account => (
              <div
                className="
                  rounded-md border border-danger/50 bg-surface-raised p-3
                "
                key={account.address.pkh}
              >
                <p className="m-0 text-xs text-text">
                  {account.label} ·{" "}
                  <span className="font-mono">
                    {truncateMiddle(account.address.pkh, 13)}
                  </span>
                </p>
                <p className="mbs-1 text-xs text-danger-light">
                  {results[account.address.pkh]?.error}
                </p>
              </div>
            ))}
          </div>
        )}
        {done.length > 0 && (
          <>
            <ul
              className="m-0 flex list-none flex-col gap-2.5 p-0"
              data-testid="upgrade-accounts-checklist"
            >
              {UPGRADE_SUCCESS_CHECKLIST.map(item => (
                <li
                  className="flex items-start gap-2 text-sm text-text"
                  key={item}
                >
                  <CheckmarkIcon
                    aria-hidden="true"
                    className="mbs-0.5 shrink-0 block-5 inline-5"
                  />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            {requiresBackup && (
              <p
                className="
                  m-0 rounded-md border border-border bg-surface-raised p-3
                  text-xs text-text-muted
                "
                data-testid="upgrade-accounts-backup"
              >
                {KEYRING_BACKUP_NOTICE}
              </p>
            )}
            {requiresBackup && (
              <UpgradeSuccessSecretsNotice onInspect={onInspectSecrets} />
            )}
          </>
        )}
      </div>
    </UpgradeAccountsStepLayout>
  );
};
