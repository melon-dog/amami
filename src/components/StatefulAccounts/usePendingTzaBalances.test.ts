import { mockMnemonicAccount } from "@amami/core";
import { accountsActions, makeStore } from "@amami/state";

vi.mock("@amami/tezos", async () => ({
  ...(await vi.importActual("@amami/tezos")),
  getRpcAccountStates: vi.fn(),
}));

import { getRpcAccountStates } from "@amami/tezos";

import { usePendingTzaBalances } from "./usePendingTzaBalances";
import { renderHook, waitFor } from "../../mocks/testUtils";

it("sums the pending tza balances read from RPC", async () => {
  const store = makeStore();
  const pending = {
    ...mockMnemonicAccount(0),
    address: {
      type: "implicit" as const,
      pkh: "tzaaDNZGhmLtn6L9vjPTWyLzQGTyLWrzxNik",
    },
    pendingInit: { salt: "aabb" },
  };
  store.dispatch(accountsActions.upsertAccount(pending));
  vi.mocked(getRpcAccountStates).mockResolvedValue([
    { address: pending.address.pkh, balance: 42 } as any,
  ]);

  const { result } = renderHook(() => usePendingTzaBalances(), { store });

  await waitFor(() => expect(result.current).toBe(42));
  expect(getRpcAccountStates).toHaveBeenCalledWith(
    [pending.address.pkh],
    expect.anything()
  );
});
