import {
  type TzaAccountMaterial,
  generateViennaKeyMaterial,
  keyringEntriesFromGenerated,
  prepareTzaAccount,
  saveImportedTzaAccounts,
  saveMnemonicTzaAccount,
  savePreparedTzaAccount,
} from "./viennaAccount";
import { type MnemonicAccount } from "@amami/core";
import { type EncryptedData, decrypt } from "@amami/crypto";
import { bytesToHex, deriveTzaAddress } from "@amami/tezos";
import { makeStore } from "../store";

const PASSWORD = "password123";

const makeMaterial = async (): Promise<TzaAccountMaterial> => {
  const keys = [
    await generateViennaKeyMaterial("default", "ed25519"),
    await generateViennaKeyMaterial("pq", "ml-dsa-44"),
    await generateViennaKeyMaterial("rescue_key", "slh-dsa-sha2-128s"),
  ];
  const salt = new Uint8Array(16).fill(3);

  return {
    keys,
    salt,
    address: deriveTzaAddress(
      keys.map(({ name, publicKey }) => ({ name, publicKey })),
      salt
    ),
  };
};

describe("Vienna account material", () => {
  it.each([
    ["ed25519", "edpk", "edsk"],
    ["secp256k1", "sppk", "spsk"],
    ["p256", "p2pk", "p2sk"],
    ["bls", "BLpk", "BLsk"],
    ["ml-dsa-44", "mdpk", "mdsk"],
    ["slh-dsa-sha2-128s", "SLpk", "SLsk"],
  ] as const)("generates a %s key pair", async (scheme, pkPrefix, skPrefix) => {
    const key = await generateViennaKeyMaterial("key", scheme);
    expect(key.publicKey.startsWith(pkPrefix)).toBe(true);
    expect(key.secretKey.startsWith(skPrefix)).toBe(true);
    expect(key.scheme).toBe(scheme);
  });

  it("prepares and saves an encrypted tza account with keyring secrets", async () => {
    const store = makeStore();
    const material = await makeMaterial();
    const prepared = await prepareTzaAccount({
      material,
      label: "tza Test",
      password: PASSWORD,
    });

    expect(prepared.account.keyring?.keys).toHaveLength(3);
    expect(prepared.account.keyringSalt).toBeTruthy();
    expect(await decrypt(prepared.encryptedSecretKey, PASSWORD)).toBe(
      material.keys.find(key => key.name === "default")?.secretKey
    );
    expect(
      await decrypt(prepared.encryptedKeyringSecretKeys.rescue_key, PASSWORD)
    ).toBe(material.keys.find(key => key.name === "rescue_key")?.secretKey);

    await store.dispatch(savePreparedTzaAccount(prepared, "mainnet") as any);
    const state = store.getState().accounts;
    expect(state.items).toEqual([
      {
        ...prepared.account,
        keyring: undefined,
        keyringSalt: undefined,
      },
    ]);
    expect(state.items[0].keyring).toBeUndefined();
    expect(state.secretKeys[material.address]).toEqual(prepared.encryptedSecretKey);
    expect(state.keyrings.mainnet?.[material.address]?.keyring).toEqual(
      prepared.account.keyring
    );
    expect(
      (state.keyrings.mainnet?.[material.address] as any)?.keyringSalt
    ).toBeUndefined();
    expect(state.keyringSecretKeys.mainnet?.[material.address]).toEqual(
      prepared.encryptedKeyringSecretKeys
    );
  });

  it("imports seed-derived tza accounts as a mnemonic group", async () => {
    const store = makeStore();
    const material = await makeMaterial();
    const salt = bytesToHex(material.salt);

    const stored = await store.dispatch(
      saveImportedTzaAccounts({
        mnemonic: "test mnemonic",
        seedFingerPrint: "print",
        password: PASSWORD,
        networkName: "mainnet",
        accounts: [
          {
            address: material.address,
            salt,
            keys: material.keys,
            derivationPath: "44'/1729'/0'/0'",
            derivationPathTemplate: "44'/1729'/?'/0'",
            label: "Address 1",
            pending: true,
          },
        ],
      }) as any
    );

    const state = store.getState().accounts;
    expect(stored).toHaveLength(1);
    expect(state.items[0]).toMatchObject({
      type: "mnemonic",
      label: "Address 1",
      pendingInit: { salt },
    });
    expect(state.seedPhrases.print).toBeDefined();
    expect(
      state.keyringSecretKeys.mainnet?.[material.address]?.default
    ).toBeDefined();
    expect(
      state.keyringSecretKeys.mainnet?.[material.address]?.rescue_key
    ).toBeDefined();
    expect(state.keyrings.mainnet?.[material.address]?.keyring).toEqual({
      keys: keyringEntriesFromGenerated(material.keys),
    });
  });

  it("keeps only the derived secrets present in an on-chain keyring", async () => {
    const store = makeStore();
    const material = await makeMaterial();
    const rescue = material.keys.find(key => key.name === "rescue_key")!;

    await store.dispatch(
      saveImportedTzaAccounts({
        mnemonic: "test mnemonic",
        seedFingerPrint: "print",
        password: PASSWORD,
        networkName: "mainnet",
        accounts: [
          {
            address: material.address,
            salt: bytesToHex(material.salt),
            keys: material.keys,
            derivationPath: "44'/1729'/0'/0'",
            derivationPathTemplate: "44'/1729'/?'/0'",
            label: "Address 1",
            pending: false,
            keyring: {
              keys: [
                {
                  name: "rescue_key",
                  scheme: "slh-dsa-sha2-128s",
                  publicKey: rescue.publicKey,
                },
              ],
            },
          },
        ],
      }) as any
    );

    const state = store.getState().accounts;
    expect(state.items[0]).not.toHaveProperty("pendingInit");
    expect(
      Object.keys(state.keyringSecretKeys.mainnet?.[material.address] ?? {})
    ).toEqual(["rescue_key"]);
  });

  it("saves a seed-derived pending tza account and replaces it on initialization", async () => {
    const store = makeStore();
    const material = await makeMaterial();
    const salt = bytesToHex(material.salt);
    const pkh: string = await store.dispatch(
      saveMnemonicTzaAccount({
        mnemonic: "test mnemonic",
        label: "Pending",
        keys: material.keys,
        salt,
        derivationPath: "44'/1729'/0'/0'",
        derivationPathTemplate: "44'/1729'/?'/0'",
        seedFingerPrint: "mockPrint",
        password: PASSWORD,
        networkName: "mainnet",
      }) as any
    );

    const state = store.getState().accounts;
    const pending = state.items[0] as MnemonicAccount;
    expect(pending.type).toBe("mnemonic");
    expect(pending.pendingInit).toEqual({ salt });
    expect(pending.seedFingerPrint).toBe("mockPrint");
    expect(state.seedPhrases.mockPrint).toBeDefined();
    expect(state.keyrings.mainnet?.[pkh]?.keyring).toEqual({
      keys: keyringEntriesFromGenerated(material.keys),
    });
    expect(state.keyringSecretKeys.mainnet?.[pkh]?.pq).toBeDefined();
    expect(state.secretKeys[pkh]).toBeUndefined();

    await store.dispatch(
      savePreparedTzaAccount(
        {
          account: { ...pending, keyringSalt: salt },
          encryptedSecretKey: { iv: "00", salt: "00", data: "00" },
          encryptedKeyringSecretKeys: Object.fromEntries(
            Object.entries(
              state.keyringSecretKeys.mainnet?.[pkh] ?? {}
            ).filter(
              (entry): entry is [string, EncryptedData] =>
                entry[1] !== undefined
            )
          ),
        },
        "mainnet"
      ) as any
    );

    const initialized = store.getState().accounts.items[0];
    expect(initialized).not.toHaveProperty("pendingInit");
    expect(store.getState().accounts.items).toHaveLength(1);
  });
});
