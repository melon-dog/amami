import { type ImplicitAccount, mockImplicitAccount } from "@amami/core";
import { VIENNANET } from "@amami/tezos";

const syncMock = vi.hoisted(() => vi.fn());
vi.mock("../keyringSync", () => ({
  syncAccountKeyring: syncMock,
}));

import {
  useSyncAccountKeyringOnMount,
  useSyncAccountKeyringsOnMount,
} from "./keyringSync";
import { makeStore } from "../store";
import { act, renderHook, waitFor } from "../testUtils";

const deferred = <T,>() => {
  let resolve!: (value: T) => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
};

type LegacyResult = { status: "legacy"; account: ImplicitAccount };

describe("useSyncAccountKeyringOnMount", () => {
  it("reports the keyring as pending until the check settles", async () => {
    const account = mockImplicitAccount(0);
    const request = deferred<LegacyResult>();
    syncMock.mockReturnValue(request.promise);

    const { result } = renderHook(
      () => useSyncAccountKeyringOnMount(account, VIENNANET),
      { store: makeStore() }
    );

    expect(result.current).toBe(true);
    expect(syncMock).toHaveBeenCalledTimes(1);

    await act(async () => {
      request.resolve({ status: "legacy", account });
      await request.promise;
    });

    await waitFor(() => expect(result.current).toBe(false));
  });

  it("stops reporting pending when the check fails", async () => {
    syncMock.mockRejectedValue(new Error("RPC unavailable"));

    const { result } = renderHook(
      () => useSyncAccountKeyringOnMount(mockImplicitAccount(0), VIENNANET),
      { store: makeStore() }
    );

    expect(result.current).toBe(true);
    await waitFor(() => expect(result.current).toBe(false));
  });
});

describe("useSyncAccountKeyringsOnMount", () => {
  it("returns the accounts whose keyring check is still pending", async () => {
    const accounts = [mockImplicitAccount(0), mockImplicitAccount(1)];
    const requests = accounts.map(() => deferred<unknown>());
    syncMock
      .mockReturnValueOnce(requests[0].promise)
      .mockReturnValueOnce(requests[1].promise);

    const { result } = renderHook(
      () => useSyncAccountKeyringsOnMount(accounts, VIENNANET),
      { store: makeStore() }
    );

    expect(result.current).toEqual(new Set(accounts.map(account => account.address.pkh)));

    await act(async () => {
      requests[0].resolve({ status: "legacy", account: accounts[0] });
      await requests[0].promise;
    });
    await waitFor(() =>
      expect(result.current).toEqual(new Set([accounts[1].address.pkh]))
    );

    await act(async () => {
      requests[1].resolve({ status: "legacy", account: accounts[1] });
      await requests[1].promise;
    });
    await waitFor(() => expect(result.current).toEqual(new Set()));
  });

  it("checks no more than four accounts at once", async () => {
    const accounts = Array.from({ length: 6 }, (_, index) =>
      mockImplicitAccount(index)
    );
    const requests = accounts.map(() => deferred<unknown>());
    let next = 0;
    syncMock.mockImplementation(() => {
      const request = requests[next];
      next += 1;
      return request.promise;
    });

    renderHook(() => useSyncAccountKeyringsOnMount(accounts, VIENNANET), {
      store: makeStore(),
    });

    expect(syncMock).toHaveBeenCalledTimes(4);

    await act(async () => {
      requests[0].resolve({ status: "legacy", account: accounts[0] });
      await requests[0].promise;
    });
    await waitFor(() => expect(syncMock).toHaveBeenCalledTimes(5));
  });
});
