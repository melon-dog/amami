import { Button, useDynamicModalActions } from "@amami/components";
import { type MnemonicAccount } from "@amami/core";

import { CheckmarkIcon, QuantumIcon } from "../../assets/icons";
import { ModalHeader } from "../ModalHeader";
import { KeyringManagerModal } from "./KeyringManagerModal";

const CHECKLIST = [
  "The tza address is initialized on-chain.",
  "Your keyring is saved in this wallet.",
  "You can now send tez and tokens from this account.",
];

const RECOVERED_CHECKLIST = [
  "The address was already initialized on-chain.",
  "Your keyring is saved in this wallet.",
  "You can now send tez and tokens from this account.",
];

/**
 * Success screen of the tza initialization wizard, mirroring the upgrade one.
 */
export const TzaInitSuccess = ({
  account,
  outcome,
  onDone,
}: {
  account: MnemonicAccount;
  outcome: "initialized" | "recovered";
  onDone: () => void;
}) => {
  const { openWith } = useDynamicModalActions();
  const isRecovered = outcome === "recovered";

  return (
    <>
      <ModalHeader
        icon={<QuantumIcon className="block-6 inline-6" />}
        subtitle={
          isRecovered
            ? "The address was already initialized on-chain, so nothing was resubmitted."
            : "Your post-quantum account is ready to send."
        }
        title={isRecovered ? "Account recovered" : "Account initialized"}
      />
      <div className="mbs-6" data-testid="tza-init-success">
        <ul className="m-0 flex list-none flex-col gap-2.5 p-0">
          {(isRecovered ? RECOVERED_CHECKLIST : CHECKLIST).map(item => (
            <li className="flex items-start gap-2 text-sm text-gray-300" key={item}>
              <CheckmarkIcon
                aria-hidden="true"
                className="mbs-0.5 shrink-0 block-5 inline-5"
              />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </div>
      <div className="mbs-4 flex flex-col gap-2">
        <Button
          className="inline-full"
          onClick={() =>
            void openWith(<KeyringManagerModal account={account} />, {
              size: "md",
            })
          }
          size="lg"
          type="button"
          variant="secondary"
        >
          Open Manage keyring
        </Button>
        <Button
          className="inline-full"
          data-testid="tza-init-success-done"
          onClick={onDone}
          size="lg"
          type="button"
        >
          Done
        </Button>
      </div>
    </>
  );
};
