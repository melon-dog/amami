import { mockMnemonicAccount } from "@amami/core";
import {
  type AmamiStore,
  accountsActions,
  isDerivedPqKey,
  makeStore,
  nextKeyringKeyIndex,
  nextRescueKeyIndex,
  nextSlip28AccountIndex,
} from "@amami/state";
import { encrypt } from "@amami/crypto";
import { mnemonic1 } from "@amami/test-utils";

import { usePqKeyDerivation } from "./usePqKeyDerivation";
import { renderHook } from "../../mocks/testUtils";

const PASSWORD = "password123";

let store: AmamiStore;
let account: ReturnType<typeof mockMnemonicAccount>;

beforeEach(async () => {
  store = makeStore();
  account = mockMnemonicAccount(2, { label: "Seed account" });
  store.dispatch(
    accountsActions.addMnemonicAccounts({
      seedFingerprint: account.seedFingerPrint,
      accounts: [account],
      encryptedMnemonic: await encrypt(mnemonic1, PASSWORD),
    })
  );
});

const params = () => ({
  mnemonic: mnemonic1,
  seedFingerPrint: account.seedFingerPrint,
  pkh: account.address.pkh,
});

describe("usePqKeyDerivation", () => {
  it("assigns a SLIP-28 account index and never reuses a rescue index", () => {
    const { result } = renderHook(() => usePqKeyDerivation(), { store });

    const first = result.current.deriveNextRescueKey(params());
    const second = result.current.deriveNextRescueKey(params());

    expect(first.publicKey).not.toBe(second.publicKey);
    expect(
      store.getState().settings.slip28AccountIndices[
        account.seedFingerPrint
      ]?.[account.address.pkh]
    ).toBe(0);
    expect(nextRescueKeyIndex(store.getState().settings, account.address.pkh)).toBe(2);
    const cached =
      store.getState().settings.pqDerivedKeys[account.seedFingerPrint] ?? [];
    expect(cached).toHaveLength(2);
    expect(cached[0]).toMatchObject({
      role: "rescue",
      scheme: "slh-dsa-sha2-128s",
      accountIndex: 0,
      keyIndex: 0,
      publicKey: first.publicKey,
    });
    expect(
      isDerivedPqKey(
        store.getState().settings,
        account.seedFingerPrint,
        second.publicKey
      )
    ).toBe(true);
  });

  it("tracks keyring indices per scheme", () => {
    const { result } = renderHook(() => usePqKeyDerivation(), { store });
    const base = {
      mnemonic: mnemonic1,
      seedFingerPrint: account.seedFingerPrint,
      pkh: account.address.pkh,
    };

    const first = result.current.deriveNextKeyringKey({
      ...base,
      scheme: "ml-dsa-44",
    });
    const second = result.current.deriveNextKeyringKey({
      ...base,
      scheme: "ml-dsa-44",
    });
    const other = result.current.deriveNextKeyringKey({
      ...base,
      scheme: "slh-dsa-sha2-128s",
    });

    expect(first.publicKey).not.toBe(second.publicKey);
    expect(first.publicKey).not.toBe(other.publicKey);
    expect(
      nextKeyringKeyIndex(store.getState().settings, account.address.pkh, "ml-dsa-44")
    ).toBe(2);
    expect(
      nextKeyringKeyIndex(
        store.getState().settings,
        account.address.pkh,
        "slh-dsa-sha2-128s"
      )
    ).toBe(1);
    expect(
      nextSlip28AccountIndex(store.getState().settings, account.seedFingerPrint)
    ).toBe(1);
  });
});
