import { useDynamicModalActions } from "@amami/components";
import { type Account, isNativeMultisigAccount } from "@amami/core";
import { useImplicitAccounts } from "@amami/state";
import { type RawPkh } from "@amami/tezos";

import { NativeMultisigReadyModal } from "../SendFlow/Multisig/Wizard/NativeMultisigReadyModal";
import { NativeMultisigRequestWizardModal } from "../SendFlow/Multisig/Wizard/NativeMultisigRequestWizardModal";
import { NativeMultisigSetupWizardModal } from "../SendFlow/Multisig/Wizard/NativeMultisigSetupWizardModal";
import { getNativeMultisigSetupStatus } from "../SendFlow/Multisig/Wizard/nativeMultisigSetup";
import {
  NATIVE_MULTISIG_SIGN_REQUEST_HINT,
  getLocalNativeMultisigSigners,
} from "../SendFlow/Multisig/Wizard/nativeMultisigSigners";

/** Native tz4 multisig wizard/signing actions shown in the account menu. */
export const useNativeMultisigActions = (account: Account) => {
  const { openWith } = useDynamicModalActions();
  const implicitAccounts = useImplicitAccounts();
  const nativeAccount =
    account.type === "multisig" && isNativeMultisigAccount(account)
      ? account
      : undefined;
  const setupStatus = nativeAccount
    ? getNativeMultisigSetupStatus(nativeAccount)
    : undefined;

  const onContinueSetup =
    nativeAccount && setupStatus
      ? () =>
        openWith(
          <NativeMultisigSetupWizardModal initialAccount={nativeAccount} />,
          { size: "md" }
        )
      : undefined;
  const onShareReadyJson = nativeAccount?.proof
    ? () =>
      openWith(<NativeMultisigReadyModal account={nativeAccount} />, {
        size: "md",
      })
    : undefined;
  const openSignMultisigRequest = (preferredPkh: RawPkh) =>
    void openWith(
      <NativeMultisigRequestWizardModal preferredPkh={preferredPkh} role="participant" />,
      { size: "lg" }
    );
  const signMultisigRequest = (() => {
    if (account.type === "secret_key" && account.curve === "bls") {
      return { onClick: () => openSignMultisigRequest(account.address.pkh) };
    }
    if (!nativeAccount) {
      return undefined;
    }
    const localSigner = getLocalNativeMultisigSigners(nativeAccount, implicitAccounts).at(0);

    return {
      disabled: !localSigner,
      hint: NATIVE_MULTISIG_SIGN_REQUEST_HINT,
      onClick: () => {
        if (localSigner) {
          openSignMultisigRequest(localSigner.address.pkh);
        }
      },
    };
  })();

  return { onContinueSetup, onShareReadyJson, signMultisigRequest };
};
