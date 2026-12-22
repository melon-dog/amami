import { mockMnemonicAccount } from "@amami/core";
import { encrypt } from "@amami/crypto";
import { accountsActions, makeStore } from "@amami/state";
import { isValidTzaPkh } from "@amami/tezos";
import { mnemonic1 } from "@amami/test-utils";

import { useDeriveTzaAccounts } from "./useDeriveTzaAccounts";
import { renderHook } from "../../mocks/testUtils";

const PASSWORD = "password123";

it("derives a pending tza account from its seedphrase group", async () => {
  const store = makeStore();
  const account = mockMnemonicAccount(0);
  store.dispatch(
    accountsActions.addMnemonicAccounts({
      seedFingerprint: account.seedFingerPrint,
      accounts: [account],
      encryptedMnemonic: await encrypt(mnemonic1, PASSWORD),
    })
  );

  const { result } = renderHook(() => useDeriveTzaAccounts(), { store });
  const created = await result.current({
    account,
    password: PASSWORD,
    label: "Address",
    count: 1,
  });

  expect(created).toHaveLength(1);
  expect(isValidTzaPkh(created[0].address.pkh)).toBe(true);
  expect(created[0].seedFingerPrint).toBe(account.seedFingerPrint);
  expect(created[0].pendingInit).toEqual({ salt: expect.any(String) });
  expect(store.getState().accounts.items).toHaveLength(2);
  expect(
    store.getState().accounts.keyringSecretKeys.mainnet?.[created[0].address.pkh]
      ?.default
  ).toBeDefined();
});
