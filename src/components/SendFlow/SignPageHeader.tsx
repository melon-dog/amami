import { type AccountOperations, type ImplicitAccount } from "@amami/core";
import { Dialog, useDialogCloseBlocked } from "@amami/components";

import { type PropsWithChildren } from "react";

import { HeaderWrapper } from "./FormPageHeader";
import { type SignPageMode } from "./utils";
import { ModalBackButton } from "../ModalBackButton";

export const headerText = (
  operationType: AccountOperations["type"],
  mode: SignPageMode
): string => {
  let action;
  switch (operationType) {
    case "implicit":
      action = mode === "batch" ? "Submit" : "Confirm";
      break;
    case "proposal":
      action = "Propose";
  }
  switch (mode) {
    case "single":
      return `${action} Transaction`;
    case "batch":
      return `${action} Batch`;
  }
};

export const subTitle = (signer: ImplicitAccount): string | undefined => {
  switch (signer.type) {
    case "ledger":
      return;
    case "mnemonic":
    case "secret_key":
      return "Enter your password to confirm this transaction.";
  }
};

// TODO: pass in AccountOperations instead of signer & operationsType
export const SignPageHeader = ({
  goBack,
  mode,
  operationsType,
  signer,
  title,
  description,
  children,
}: PropsWithChildren<{
  goBack?: () => void;
  mode: SignPageMode;
  operationsType: AccountOperations["type"];
  signer: ImplicitAccount;
  title?: string;
  description?: string;
}>) => {
  const closeBlocked = useDialogCloseBlocked();

  return (
    <HeaderWrapper>
      {goBack && !closeBlocked && <ModalBackButton onClick={goBack} />}
      <h2 className="text-2xl font-semibold" data-testid="sign-page-header">
        {title || headerText(operationsType, mode)}
      </h2>
      <p className="mbs-2.5 text-center text-sm text-gray-400">{description || subTitle(signer)}</p>
      <Dialog.CloseTrigger aria-label="Close" />
      {children}
    </HeaderWrapper>
  );
};
