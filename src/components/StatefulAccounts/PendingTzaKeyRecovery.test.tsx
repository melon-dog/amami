import { mockMnemonicAccount } from "@amami/core";
import { encrypt } from "@amami/crypto";
import { accountsActions, makeStore } from "@amami/state";
import { mnemonic1 } from "@amami/test-utils";

import { deriveTzaMaterial } from "./deriveTzaMaterial";
import { PendingTzaKeyRecovery } from "./PendingTzaKeyRecovery";
import { act, render, screen, userEvent, waitFor } from "../../mocks/testUtils";

const PASSWORD = "password123";

describe("<PendingTzaKeyRecovery />", () => {
  it("restores the keyring keys from the seed phrase", async () => {
    const store = makeStore();
    const material = deriveTzaMaterial({ mnemonic: mnemonic1, accountIndex: 0 });
    const account = {
      ...mockMnemonicAccount(0),
      address: { type: "implicit" as const, pkh: material.address },
      keyring: {
        keys: material.keys.map(({ name, scheme, publicKey }) => ({
          name,
          scheme,
          publicKey,
        })),
      },
      pendingInit: { networkName: "mainnet" as const, salt: material.salt },
    };
    store.dispatch(
      accountsActions.addMnemonicAccounts({
        seedFingerprint: account.seedFingerPrint,
        accounts: [account],
        encryptedMnemonic: await encrypt(mnemonic1, PASSWORD),
      })
    );

    const user = userEvent.setup();
    render(<PendingTzaKeyRecovery account={account} />, { store });

    await act(() =>
      user.type(screen.getByTestId("pending-recovery-password"), PASSWORD)
    );
    await act(() => user.tab());
    await act(() => user.click(screen.getByTestId("recover-pending-keys")));

    await waitFor(
      () =>
        expect(
          store.getState().accounts.keyringSecretKeys.mainnet?.[
            account.address.pkh
          ]?.default
        ).toBeDefined(),
      { timeout: 20000 }
    );
    expect(
      store.getState().accounts.keyringSecretKeys.mainnet?.[
        account.address.pkh
      ]?.rescue_key
    ).toBeDefined();
  });

  it("rejects a password that cannot decrypt the seed", async () => {
    const store = makeStore();
    const material = deriveTzaMaterial({ mnemonic: mnemonic1, accountIndex: 0 });
    const account = {
      ...mockMnemonicAccount(0),
      address: { type: "implicit" as const, pkh: material.address },
      pendingInit: { networkName: "mainnet" as const, salt: material.salt },
    };
    store.dispatch(
      accountsActions.addMnemonicAccounts({
        seedFingerprint: account.seedFingerPrint,
        accounts: [account],
        encryptedMnemonic: await encrypt(mnemonic1, PASSWORD),
      })
    );

    const user = userEvent.setup();
    render(<PendingTzaKeyRecovery account={account} />, { store });

    await act(() =>
      user.type(screen.getByTestId("pending-recovery-password"), "wrong-password")
    );
    await act(() => user.tab());
    await act(() => user.click(screen.getByTestId("recover-pending-keys")));

    expect(await screen.findByTestId("pending-recovery-error")).toBeInTheDocument();
    expect(
      store.getState().accounts.keyringSecretKeys.mainnet?.[
        account.address.pkh
      ]
    ).toBeUndefined();
  });
});
