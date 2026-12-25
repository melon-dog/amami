import { Button } from "@amami/components";

import { KeyIcon, QuantumIcon, WalletPlusIcon } from "../../../assets/icons";
import { ModalContentWrapper } from "../ModalContentWrapper";
import { type OnboardingStep } from "../OnboardingStep";

/**
 * Account kind selection, shown after the seed is created so both kinds share
 * the same seed backup. The post-quantum option comes first on purpose.
 */
export const AccountType = ({
  account,
  goToStep,
}: {
  account: { mnemonic: string; label: string; mode: "create" | "restore" };
  goToStep: (step: OnboardingStep) => void;
}) => (
  <ModalContentWrapper
    icon={<WalletPlusIcon />}
    subtitle="Choose how the new account signs. Both options are backed up by the seed phrase you just saved."
    title="Choose Account Type"
  >
    <div className="flex flex-col gap-4 inline-full">
      <Button
        className="cursor-pointer inline-full"
        data-testid="create-tza-address-button"
        leftIcon={
          <QuantumIcon
            className="block-4 inline-4"
            data-testid="quantum-icon"
          />
        }
        onClick={_ =>
          goToStep(
            account.mode === "restore"
              ? {
                type: "importTzaAccount",
                account: { mnemonic: account.mnemonic, label: account.label },
              }
              : {
                type: "deriveTzaAccount",
                account: { mnemonic: account.mnemonic, label: account.label },
              }
          )
        }
        size="lg"
        variant="primary"
      >
        Post-quantum tza account
      </Button>
      <p className="text-sm text-text-muted">
        A stateful keyring with a rescue key. It must be funded and
        initialized on-chain before it can send.
      </p>
      <Button
        className="cursor-pointer inline-full"
        data-testid="create-classic-account"
        leftIcon={<KeyIcon className="block-4 inline-4" stroke="currentColor" />}
        onClick={_ =>
          goToStep({
            type: "derivationPath",
            account: {
              type: "mnemonic",
              mnemonic: account.mnemonic,
              label: account.label,
            },
          })
        }
        size="lg"
        variant="tertiary"
      >
        Classic account
      </Button>
      <p className="text-sm text-text-muted">
        A classic Tezos key (tz1-tz4 or BLS). It works on every network, but it
        should be upgraded to a stateful account later from the account menu.
      </p>
    </div>
  </ModalContentWrapper>
);
