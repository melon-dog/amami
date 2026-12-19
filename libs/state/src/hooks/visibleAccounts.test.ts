import { mockMnemonicAccount, mockMultisigAccount, mockSecretKeyAccount } from "@amami/core";

import {
  useHiddenAccounts,
  useVisibleAccountPkhs,
  useVisibleAccounts,
  useVisibleImplicitAccounts,
  useVisibleMultisigAccounts,
} from "./visibleAccounts";
import { accountsActions } from "../slices";
import { type AmamiStore, makeStore } from "../store";
import { addTestAccounts, renderHook } from "../testUtils";

let store: AmamiStore;

const mnemonic = mockMnemonicAccount(0);
const secretKey = mockSecretKeyAccount(1);
const multisig = mockMultisigAccount(2);

beforeEach(() => {
  store = makeStore();
  addTestAccounts(store, [mnemonic, secretKey, multisig]);
});

describe("visible account hooks", () => {
  it("returns all accounts when none are hidden", () => {
    const { result } = renderHook(() => useVisibleAccounts(), { store });

    expect(result.current).toEqual([mnemonic, secretKey, multisig]);
  });

  it("filters hidden implicit and multisig accounts", () => {
    store.dispatch(
      accountsActions.setAccountHidden({ pkh: secretKey.address.pkh, hidden: true })
    );
    store.dispatch(
      accountsActions.setAccountHidden({ pkh: multisig.address.pkh, hidden: true })
    );

    const { result: visibleAccounts } = renderHook(() => useVisibleAccounts(), { store });
    const { result: visibleImplicitAccounts } = renderHook(() => useVisibleImplicitAccounts(), {
      store,
    });
    const { result: visiblePkhs } = renderHook(() => useVisibleAccountPkhs(), { store });
    const { result: hiddenAccounts } = renderHook(() => useHiddenAccounts(), { store });

    expect(visibleAccounts.current).toEqual([mnemonic]);
    expect(visibleImplicitAccounts.current).toEqual([mnemonic]);
    expect(visiblePkhs.current).toEqual([mnemonic.address.pkh]);
    expect(hiddenAccounts.current).toEqual([secretKey.address.pkh, multisig.address.pkh]);
  });

  it("filters hidden multisig accounts", () => {
    store.dispatch(
      accountsActions.setAccountHidden({ pkh: multisig.address.pkh, hidden: true })
    );

    const { result } = renderHook(() => useVisibleMultisigAccounts(), { store });

    expect(result.current).toEqual([]);
  });

  it("keeps stable references while the hidden accounts do not change", () => {
    const { result, rerender } = renderHook(() => useVisibleAccounts(), { store });
    const firstResult = result.current;

    rerender();

    expect(result.current).toBe(firstResult);
  });
});
