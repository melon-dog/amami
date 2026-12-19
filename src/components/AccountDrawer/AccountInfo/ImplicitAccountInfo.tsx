import { type ImplicitAccount } from "@amami/core";

import { PublicInfoRow } from "../../PublicInfoRow";

export const ImplicitAccountInfo = ({ account }: { account: ImplicitAccount }) => {
  const defaultKey = account.keyring?.keys.find(key => key.name === "default");
  const signingCurve = defaultKey?.scheme ?? account.curve;
  const publicKey = defaultKey?.publicKey ?? account.pk;
  const showProofOfPossession =
    account.type === "secret_key" &&
    account.curve === "bls" &&
    signingCurve === "bls" &&
    publicKey === account.pk;

  const derivationRows =
    account.type === "mnemonic" || account.type === "ledger"
      ? [
          ...(account.derivationPathTemplate
            ? [
                {
                  label: "Template",
                  value: account.derivationPathTemplate,
                  copyLabel: "Copy derivation template",
                },
              ]
            : []),
          ...(account.derivationPath
            ? [
                {
                  label: "Path",
                  value: account.derivationPath,
                  copyLabel: "Copy derivation path",
                },
              ]
            : []),
        ]
      : [];

  return (
    <>
      {derivationRows.map(({ label, value, copyLabel }) => (
        <PublicInfoRow
          copyLabel={copyLabel}
          key={label}
          label={label}
          value={value}
        />
      ))}
      <PublicInfoRow label="Signing curve" value={signingCurve} />
      <PublicInfoRow
        copyLabel="Copy public key"
        label="Public key"
        testId="account-public-key"
        value={publicKey}
      />
      {showProofOfPossession && (
        <PublicInfoRow
          copyLabel="Copy proof of possession"
          label="Proof of possession"
          testId="account-proof"
          value={account.proof}
        />
      )}
    </>
  );
};
