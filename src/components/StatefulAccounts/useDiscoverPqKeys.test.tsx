import { mockMnemonicAccount } from "@amami/core";
import { type AmamiStore, accountsActions, makeStore } from "@amami/state";
import { decrypt, encrypt } from "@amami/crypto";
import { mnemonic1 } from "@amami/test-utils";

import { deriveRescueKey } from "./pqKeyDerivation";
import { useDiscoverPqKeys } from "./useDiscoverPqKeys";
import { act, renderHook } from "../../mocks/testUtils";

const syncAccountKeyringMock = vi.hoisted(() => vi.fn());
vi.mock("@amami/state", async () => ({
  ...(await vi.importActual("@amami/state")),
  useSyncAccountKeyring: () => syncAccountKeyringMock,
}));

const PASSWORD = "password123";

let store: AmamiStore;
let account: ReturnType<typeof mockMnemonicAccount>;
let derived: ReturnType<typeof deriveRescueKey>;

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
  derived = deriveRescueKey({
    mnemonic: mnemonic1,
    accountIndex: 0,
    keyIndex: 0,
  });
  syncAccountKeyringMock.mockReset();
  syncAccountKeyringMock.mockResolvedValue({
    status: "synced",
    account,
    keyring: {
      keys: [
        { name: "default", scheme: "ed25519", publicKey: account.pk },
        {
          name: "rescue_key",
          scheme: "slh-dsa-sha2-128s",
          publicKey: derived.publicKey,
        },
      ],
    },
  });
});

const run = async () => {
  const { result } = renderHook(() => useDiscoverPqKeys(), { store });
  let summary: { recovered: number } | undefined;
  await act(async () => {
    summary = await result.current({ accounts: [account], password: PASSWORD });
  });
  return summary;
};

describe("useDiscoverPqKeys", () => {
  it("stores the secrets of on-chain keyring keys derived from the seed", async () => {
    expect(await run()).toEqual({ recovered: 1 });

    const stored =
      store.getState().accounts.keyringSecretKeys.mainnet?.[
        account.address.pkh
      ]?.rescue_key;
    expect(stored).toBeDefined();
    expect(await decrypt(stored!, PASSWORD)).toBe(derived.secretKey);
  });

  it("does nothing when the account is not stateful", async () => {
    syncAccountKeyringMock.mockResolvedValue({ status: "legacy", account });

    expect(await run()).toEqual({ recovered: 0 });
    expect(
      store.getState().accounts.keyringSecretKeys.mainnet?.[account.address.pkh]
    ).toBeUndefined();
  });

  it("does not overwrite an existing secret", async () => {
    const existing = await encrypt("existing-secret", PASSWORD);
    store.dispatch(
      accountsActions.addKeyringSecretKey({
        networkName: "mainnet",
        pkh: account.address.pkh,
        keyName: "rescue_key",
        encryptedSecretKey: existing,
      })
    );

    expect(await run()).toEqual({ recovered: 0 });
    expect(
      store.getState().accounts.keyringSecretKeys.mainnet?.[account.address.pkh]
        ?.rescue_key
    ).toEqual(existing);
  });

  it("does not throw when the RPC fails", async () => {
    syncAccountKeyringMock.mockRejectedValue(new Error("RPC unavailable"));

    expect(await run()).toEqual({ recovered: 0 });
  });
});
