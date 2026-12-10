import { type ImplicitAccount } from "@amami/core";

type RemovalScope = "all" | "single";

const INTRO: Record<RemovalScope, string> = {
  all: "Removing all your accounts will off-board you from Amami.",
  single: "Removing your last account will off-board you from Amami.",
};

const SUBJECT: Record<RemovalScope, string> = {
  all: "Your accounts",
  single: "Your account",
};

const KEPT = "Your contacts and settings will be kept.";

export const getOffboardingRemovalDescription = (
  type: ImplicitAccount["type"],
  scope: RemovalScope
) => {
  const intro = `${INTRO[scope]} ${SUBJECT[scope]}`;
  const secretKeyLabel = scope === "all" ? "secret keys" : "secret key";
  const privateKeyVerb =
    scope === "all" ? "private keys stay" : "private key stays";

  switch (type) {
    case "mnemonic":
      return `${intro} and the recovery phrase stored on this computer will be removed. ${KEPT} Make sure you have your recovery phrase saved.`;
    case "secret_key":
      return `${intro} and the ${secretKeyLabel} stored on this computer will be removed. ${KEPT} Make sure you have your ${secretKeyLabel} saved.`;
    case "ledger":
      return `${intro} will be removed, but the ${privateKeyVerb} on your Ledger device. ${KEPT}`;
  }
};
