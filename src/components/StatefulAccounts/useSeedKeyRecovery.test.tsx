import { mockMnemonicAccount } from "@amami/core";
import {
  type AmamiStore,
  accountsActions,
  makeStore,
  settingsActions,
} from "@amami/state";
import { decrypt, encrypt } from "@amami/crypto";
import { mnemonic1 } from "@amami/test-utils";

import { useSeedKeyRecovery } from "./useSeedKeyRecovery";
import { act, renderHook } from "../../mocks/testUtils";

vi.mock("./pqKeyDerivation", () => ({
  deriveRescueKey: vi.fn(
    ({ accountIndex, keyIndex }: { accountIndex: number; keyIndex: number }) => ({
      publicKey: `SLpk-${accountIndex}-${keyIndex}`,
      secretKey: `SLsk-${accountIndex}-${keyIndex}`,
    })
  ),
  deriveKeyringKey: vi.fn(
    ({
      accountIndex,
      scheme,
      keyIndex,
    }: {
      accountIndex: number;
      scheme: string;
      keyIndex: number;
    }) => ({
      publicKey: `${scheme}-${accountIndex}-${keyIndex}`,
      secretKey: `secret-${scheme}-${accountIndex}-${keyIndex}`,
    })
  ),
}));

const PASSWORD = "password123";

let store: AmamiStore;
let account: ReturnType<typeof mockMnemonicAccount>;

const run = async () => {
  const { result } = renderHook(() => useSeedKeyRecovery(), { store });
  let summary: Awaited<ReturnType<typeof result.current>> | undefined;
  await act(async () => {
    summary = await result.current({
      mnemonic: mnemonic1,
      seedFingerPrint: account.seedFingerPrint,
      password: PASSWORD,
    });
  });
  return summary;
};

beforeEach(() => {
  store = makeStore();
  account = mockMnemonicAccount(0, { label: "Seed account" });
  store.dispatch(accountsActions.addAccount(account));
  store.dispatch(
    accountsActions.setAccountKeyring({
      networkName: "mainnet",
      pkh: account.address.pkh,
      keyring: {
        keys: [
          { name: "default", scheme: "ed25519", publicKey: account.pk },
          {
            name: "rescue_key",
            scheme: "slh-dsa-sha2-128s",
            publicKey: "SLpk-0-0",
          },
          { name: "ml-dsa-44", scheme: "ml-dsa-44", publicKey: "ml-dsa-44-0-0" },
        ],
      },
    })
  );
  store.dispatch(
    settingsActions.recordDerivedPqKeys({
      seedFingerPrint: account.seedFingerPrint,
      keys: [
        {
          role: "rescue",
          scheme: "slh-dsa-sha2-128s",
          accountIndex: 0,
          keyIndex: 0,
          publicKey: "SLpk-0-0",
        },
        {
          role: "keyring",
          scheme: "ml-dsa-44",
          accountIndex: 0,
          keyIndex: 0,
          publicKey: "ml-dsa-44-0-0",
        },
      ],
    })
  );
});

describe("useSeedKeyRecovery", () => {
  it("stores the secrets of cached keys which belong to the keyring", async () => {
    expect(await run()).toEqual({ matched: 2, recovered: 2 });

    const stored =
      store.getState().accounts.keyringSecretKeys.mainnet?.[
        account.address.pkh
      ];
    const rescue = stored?.rescue_key;
    const mlDsa = stored?.["ml-dsa-44"];
    expect(rescue).toBeDefined();
    expect(mlDsa).toBeDefined();
    expect(await decrypt(rescue!, PASSWORD)).toBe("SLsk-0-0");
    expect(await decrypt(mlDsa!, PASSWORD)).toBe("secret-ml-dsa-44-0-0");
  });

  it("never overwrites an existing secret", async () => {
    const existing = await encrypt("existing", PASSWORD);
    store.dispatch(
      accountsActions.addKeyringSecretKey({
        networkName: "mainnet",
        pkh: account.address.pkh,
        keyName: "rescue_key",
        encryptedSecretKey: existing,
      })
    );

    expect(await run()).toEqual({ matched: 2, recovered: 1 });
    expect(
      store.getState().accounts.keyringSecretKeys.mainnet?.[
        account.address.pkh
      ]?.rescue_key
    ).toEqual(existing);
  });

  it("does nothing when the seed has no cached keys", async () => {
    store.dispatch(
      settingsActions.recordDerivedPqKeys({
        seedFingerPrint: account.seedFingerPrint,
        keys: [],
      })
    );

    expect(await run()).toEqual({ matched: 0, recovered: 0 });
  });
});
