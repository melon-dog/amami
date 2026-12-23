import { mockMnemonicAccount } from "@amami/core";
import { VIENNANET } from "@amami/tezos";

const syncMock = vi.hoisted(() => vi.fn());
vi.mock("@amami/state", async () => ({
  ...(await vi.importActual("@amami/state")),
  useSyncAccountKeyring: () => syncMock,
}));

import {
  type AmamiStore,
  accountsActions,
  addTestAccount,
  makeStore,
  networksActions,
} from "@amami/state";

import { UpgradeAccountsSelectStep } from "./UpgradeAccountsSelectStep";
import { render, screen } from "../../mocks/testUtils";

let store: AmamiStore;
const account = mockMnemonicAccount(0);
const keyring = {
  keys: [{ name: "default", scheme: "ed25519" as const, publicKey: "edpk1" }],
};

beforeEach(() => {
  store = makeStore();
  store.dispatch(networksActions.setCurrent(VIENNANET));
  addTestAccount(store, account);
  syncMock.mockReset();
  // Like the real sync, cache the verified keyring in the store.
  syncMock.mockImplementation(async (item: typeof account) => {
    store.dispatch(
      accountsActions.setAccountKeyring({
        networkName: VIENNANET.name,
        pkh: item.address.pkh,
        keyring,
        authenticatorHash: "aa",
        syncedAt: Date.now(),
        chainId: "NetX",
      })
    );
    return { status: "synced", account: item, keyring };
  });
});

describe("<UpgradeAccountsSelectStep />", () => {
  it("checks each upgradable account once even when the sync updates the store", async () => {
    render(<UpgradeAccountsSelectStep onContinue={vi.fn()} />, { store });

    expect(await screen.findByTestId("upgrade-accounts-list")).toBeInTheDocument();
    expect(syncMock).toHaveBeenCalledTimes(1);
  });

  it("limits how many keyring syncs run at once", async () => {
    for (let index = 1; index <= 6; index++) {
      addTestAccount(store, mockMnemonicAccount(index));
    }
    let inFlight = 0;
    let maxInFlight = 0;
    syncMock.mockImplementation(async (item: typeof account) => {
      inFlight += 1;
      maxInFlight = Math.max(maxInFlight, inFlight);
      await new Promise(resolve => setTimeout(resolve, 10));
      inFlight -= 1;
      return { status: "legacy", account: item };
    });

    render(<UpgradeAccountsSelectStep onContinue={vi.fn()} />, { store });

    expect(await screen.findByTestId("upgrade-accounts-list")).toBeInTheDocument();
    expect(maxInFlight).toBeLessThanOrEqual(4);
    expect(maxInFlight).toBeGreaterThan(1);
    expect(syncMock).toHaveBeenCalledTimes(7);
  });
});
