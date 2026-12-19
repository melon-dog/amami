import { mockMnemonicAccount } from "@amami/core";
import {
  getMultisigContractsCount,
  getRelevantMultisigContracts,
  multisigsFixture,
} from "@amami/multisig";
import { accountsActions, addTestAccount, makeStore } from "@amami/state";

import { act, renderHook, waitFor } from "./testUtils";
import { usePollMultisigs } from "./usePollMultisigs";

vi.mock("@amami/multisig", async () => ({
  ...(await vi.importActual("@amami/multisig")),
  getMultisigContractsCount: vi.fn(),
  getRelevantMultisigContracts: vi.fn(),
}));

describe("usePollMultisigs", () => {
  it("fetches multisigs and updates the state", async () => {
    const store = makeStore();
    addTestAccount(store, mockMnemonicAccount(0));
    vi.mocked(getMultisigContractsCount).mockResolvedValue(multisigsFixture.length);
    vi.mocked(getRelevantMultisigContracts).mockResolvedValue(multisigsFixture);

    renderHook(() => usePollMultisigs(), { store });

    const expected = [
      { ...multisigsFixture[0], label: "Address 1", type: "multisig" },
      { ...multisigsFixture[1], label: "Address 2", type: "multisig" },
      { ...multisigsFixture[2], label: "Address 3", type: "multisig" },
    ];

    await waitFor(() => expect(store.getState().multisigs.items).toEqual(expected));
    expect(store.getState().multisigs.labelsMap).toEqual(
      Object.fromEntries(
        multisigsFixture.map((multisig, i) => [multisig.address.pkh, expected[i].label])
      )
    );
  });

  it("avoids default labels used by accounts", async () => {
    const store = makeStore();
    addTestAccount(store, mockMnemonicAccount(0, { label: "Address 1" }));
    vi.mocked(getMultisigContractsCount).mockResolvedValue(multisigsFixture.length);
    vi.mocked(getRelevantMultisigContracts).mockResolvedValue(multisigsFixture);

    renderHook(() => usePollMultisigs(), { store });

    await waitFor(() =>
      expect(store.getState().multisigs.items.map(multisig => multisig.label)).toEqual([
        "Address 2",
        "Address 3",
        "Address 4",
      ])
    );
  });

  it("skips the full scan when the multisig count is unchanged", async () => {
    const store = makeStore();
    addTestAccount(store, mockMnemonicAccount(0));
    vi.mocked(getMultisigContractsCount).mockResolvedValue(multisigsFixture.length);
    vi.mocked(getRelevantMultisigContracts).mockResolvedValue(multisigsFixture);

    const { result } = renderHook(() => usePollMultisigs(), { store });

    await waitFor(() => expect(store.getState().multisigs.items).toHaveLength(3));
    expect(getRelevantMultisigContracts).toHaveBeenCalledTimes(1);

    await act(async () => {
      await result.current.refetch();
    });

    expect(getMultisigContractsCount).toHaveBeenCalledTimes(2);
    expect(getRelevantMultisigContracts).toHaveBeenCalledTimes(1);
  });

  it("rescans when the multisig count changes", async () => {
    const store = makeStore();
    addTestAccount(store, mockMnemonicAccount(0));
    vi.mocked(getMultisigContractsCount).mockResolvedValueOnce(3).mockResolvedValueOnce(4);
    vi.mocked(getRelevantMultisigContracts)
      .mockResolvedValueOnce(multisigsFixture)
      .mockResolvedValueOnce(multisigsFixture.slice(0, 1));

    const { result } = renderHook(() => usePollMultisigs(), { store });

    await waitFor(() => expect(store.getState().multisigs.items).toHaveLength(3));

    await act(async () => {
      await result.current.refetch();
    });

    expect(getRelevantMultisigContracts).toHaveBeenCalledTimes(2);
    await waitFor(() => expect(store.getState().multisigs.items).toHaveLength(1));
  });

  it("scans only visible accounts", async () => {
    const store = makeStore();
    const visible = mockMnemonicAccount(0);
    const hidden = mockMnemonicAccount(1);
    addTestAccount(store, visible);
    addTestAccount(store, hidden);
    store.dispatch(accountsActions.setAccountHidden({ pkh: hidden.address.pkh, hidden: true }));
    vi.mocked(getMultisigContractsCount).mockResolvedValue(multisigsFixture.length);
    vi.mocked(getRelevantMultisigContracts).mockResolvedValue([]);

    renderHook(() => usePollMultisigs(), { store });

    await waitFor(() =>
      expect(getRelevantMultisigContracts).toHaveBeenCalledWith(
        new Set([visible.address.pkh]),
        store.getState().networks.current,
        multisigsFixture.length
      )
    );
  });

  it("makes no requests when every account is hidden", async () => {
    const store = makeStore();
    const account = mockMnemonicAccount(0);
    addTestAccount(store, account);
    store.dispatch(accountsActions.setAccountHidden({ pkh: account.address.pkh, hidden: true }));

    const { result } = renderHook(() => usePollMultisigs(), { store });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(getMultisigContractsCount).not.toHaveBeenCalled();
    expect(getRelevantMultisigContracts).not.toHaveBeenCalled();
  });

  it("keeps a multisig while another signer is visible", async () => {
    const store = makeStore();
    const hiddenSigner = mockMnemonicAccount(1);
    addTestAccount(store, hiddenSigner);
    addTestAccount(store, mockMnemonicAccount(2));
    store.dispatch(
      accountsActions.setAccountHidden({ pkh: hiddenSigner.address.pkh, hidden: true })
    );
    vi.mocked(getMultisigContractsCount).mockResolvedValue(multisigsFixture.length);
    vi.mocked(getRelevantMultisigContracts).mockImplementation(async pkhs =>
      multisigsFixture.filter(multisig => multisig.signers.some(signer => pkhs.has(signer.pkh)))
    );

    renderHook(() => usePollMultisigs(), { store });

    await waitFor(() =>
      expect(store.getState().multisigs.items.map(item => item.address.pkh)).toEqual([
        multisigsFixture[1].address.pkh,
      ])
    );
  });

  it("removes the multisig when its only signer is hidden", async () => {
    const store = makeStore();
    const signer = mockMnemonicAccount(3);
    addTestAccount(store, signer);
    vi.mocked(getMultisigContractsCount).mockResolvedValue(multisigsFixture.length);
    vi.mocked(getRelevantMultisigContracts).mockImplementation(async pkhs =>
      multisigsFixture.filter(multisig => multisig.signers.some(s => pkhs.has(s.pkh)))
    );

    renderHook(() => usePollMultisigs(), { store });

    await waitFor(() => expect(store.getState().multisigs.items).toHaveLength(1));

    act(() => {
      store.dispatch(accountsActions.setAccountHidden({ pkh: signer.address.pkh, hidden: true }));
    });

    await waitFor(() => expect(store.getState().multisigs.items).toEqual([]));
  });
});
