import {
  type MnemonicAccount,
  mockImplicitAccount,
  mockLedgerAccount,
  mockMnemonicAccount,
  mockSecretKeyAccount,
} from "@amami/core";

import { mockImplicitAddress } from "@amami/tezos";

import { accountsActions } from "./accounts";
import { type AmamiStore, makeStore } from "../../store";
import { addTestAccount } from "../../testUtils";

let store: AmamiStore;

beforeEach(() => {
  store = makeStore();
});

describe("accountsSlice", () => {
  test("store should initialize with empty state", () => {
    expect(store.getState().accounts).toEqual({
      items: [],
      hiddenAccounts: [],
      seedPhrases: {},
      secretKeys: {},
      keyrings: {},
      keyringSecretKeys: {},
      pendingKeyringSecrets: {},
      tzaDrafts: {},
      password: "",
    });
  });

  describe("setAccountHidden", () => {
    const mnemonic = mockMnemonicAccount(0);
    const secretKey = mockSecretKeyAccount(1);

    beforeEach(() => {
      addTestAccount(store, mnemonic);
      addTestAccount(store, secretKey);
    });

    it("hides and shows accounts idempotently", () => {
      store.dispatch(
        accountsActions.setAccountHidden({ pkh: secretKey.address.pkh, hidden: true })
      );
      store.dispatch(
        accountsActions.setAccountHidden({ pkh: secretKey.address.pkh, hidden: true })
      );

      expect(store.getState().accounts.hiddenAccounts).toEqual([secretKey.address.pkh]);

      store.dispatch(
        accountsActions.setAccountHidden({ pkh: secretKey.address.pkh, hidden: false })
      );
      store.dispatch(
        accountsActions.setAccountHidden({ pkh: secretKey.address.pkh, hidden: false })
      );

      expect(store.getState().accounts.hiddenAccounts).toEqual([]);
    });

    it("changes the current account when hiding it", () => {
      store.dispatch(accountsActions.setCurrent(secretKey.address.pkh));
      store.dispatch(
        accountsActions.setAccountHidden({ pkh: secretKey.address.pkh, hidden: true })
      );

      expect(store.getState().accounts.current).toEqual(mnemonic.address.pkh);
    });

    it("skips hidden accounts when changing the current account", () => {
      const ledger = mockLedgerAccount(2);
      addTestAccount(store, ledger);
      store.dispatch(accountsActions.setCurrent(secretKey.address.pkh));

      store.dispatch(
        accountsActions.setAccountHidden({ pkh: mnemonic.address.pkh, hidden: true })
      );
      store.dispatch(
        accountsActions.setAccountHidden({ pkh: secretKey.address.pkh, hidden: true })
      );

      expect(store.getState().accounts.current).toEqual(ledger.address.pkh);
    });

    it("removes the hidden flag when the account is removed", () => {
      store.dispatch(
        accountsActions.setAccountHidden({ pkh: secretKey.address.pkh, hidden: true })
      );

      store.dispatch(accountsActions.removeAccount(secretKey));

      expect(store.getState().accounts.hiddenAccounts).toEqual([]);
    });

    it("removes hidden flags when a mnemonic group is removed", () => {
      store.dispatch(
        accountsActions.setAccountHidden({ pkh: mnemonic.address.pkh, hidden: true })
      );

      store.dispatch(
        accountsActions.removeMnemonicAndAccounts({ fingerPrint: mnemonic.seedFingerPrint })
      );

      expect(store.getState().accounts.hiddenAccounts).toEqual([]);
    });

    it("removes hidden flags for the given addresses", () => {
      store.dispatch(
        accountsActions.setAccountHidden({ pkh: secretKey.address.pkh, hidden: true })
      );

      store.dispatch(accountsActions.removeHiddenAccounts([secretKey.address.pkh]));

      expect(store.getState().accounts.hiddenAccounts).toEqual([]);
    });
  });

  describe("removeMnemonicAndAccounts", () => {
    it("deletes seedphrases and all derived accounts", () => {
      store.dispatch(
        accountsActions.addMnemonicAccounts({
          seedFingerprint: "mockPrint1",
          accounts: [
            mockImplicitAccount(1, undefined, "mockPrint1") as MnemonicAccount,
            mockImplicitAccount(3, undefined, "mockPrint1") as MnemonicAccount,
          ],
          encryptedMnemonic: {} as any,
        })
      );

      store.dispatch(
        accountsActions.addMnemonicAccounts({
          seedFingerprint: "mockPrint2",
          accounts: [mockImplicitAccount(2, undefined, "mockPrint2") as MnemonicAccount],
          encryptedMnemonic: {} as any,
        })
      );

      expect(store.getState().accounts).toEqual({
        items: [
          mockImplicitAccount(1, undefined, "mockPrint1"),
          mockImplicitAccount(3, undefined, "mockPrint1"),
          mockImplicitAccount(2, undefined, "mockPrint2"),
        ],
        hiddenAccounts: [],
        seedPhrases: { mockPrint1: {}, mockPrint2: {} },
        secretKeys: {},
        keyrings: {},
        keyringSecretKeys: {},
        pendingKeyringSecrets: {},
        tzaDrafts: {},
        password: "",
      });

      store.dispatch(accountsActions.removeMnemonicAndAccounts({ fingerPrint: "mockPrint1" }));

      expect(store.getState().accounts).toEqual({
        items: [mockImplicitAccount(2, undefined, "mockPrint2")],
        hiddenAccounts: [],
        seedPhrases: { mockPrint2: {} },
        secretKeys: {},
        keyrings: {},
        keyringSecretKeys: {},
        pendingKeyringSecrets: {},
        tzaDrafts: {},
        password: "",
      });
    });
  });

  describe("removeNonMnemonicAccounts", () => {
    const mnemonic = mockMnemonicAccount(0);
    const ledger = mockLedgerAccount(3);
    const secretKey1 = mockSecretKeyAccount(4);
    const secretKey2 = mockSecretKeyAccount(5);

    beforeEach(() => {
      addTestAccount(store, mnemonic);
      addTestAccount(store, ledger);
      addTestAccount(store, secretKey1);
      addTestAccount(store, secretKey2);
      store.dispatch(
        accountsActions.addSecretKey({
          pkh: secretKey1.address.pkh,
          encryptedSecretKey: "encryptedSecretKey1" as any,
        })
      );
      store.dispatch(
        accountsActions.addSecretKey({
          pkh: secretKey2.address.pkh,
          encryptedSecretKey: "encryptedSecretKey2" as any,
        })
      );
    });

    it("does nothing for mnemonic account", () => {
      store.dispatch(
        accountsActions.removeNonMnemonicAccounts({
          accountType: "mnemonic",
        })
      );
      expect(store.getState().accounts.items).toHaveLength(4);
      expect(Object.keys(store.getState().accounts.secretKeys)).toHaveLength(2);
    });

    it("should remove ledger account", () => {
      store.dispatch(
        accountsActions.removeNonMnemonicAccounts({
          accountType: "ledger",
        })
      );
      expect(store.getState().accounts.items).toEqual([
        mnemonic,
        secretKey1,
        secretKey2,
      ]);
      expect(Object.keys(store.getState().accounts.secretKeys)).toHaveLength(2);
    });

    it("removes multiple secret key accounts & stored secret keys", () => {
      store.dispatch(
        accountsActions.removeNonMnemonicAccounts({
          accountType: "secret_key",
        })
      );
      expect(store.getState().accounts.items).toEqual([mnemonic, ledger]);
      expect(store.getState().accounts.secretKeys).toEqual({});
    });

  });

  describe("removeAccount", () => {
    const mnemonic = mockMnemonicAccount(0);
    const ledger = mockLedgerAccount(3);
    const secretKey = mockSecretKeyAccount(4);

    beforeEach(() => {
      addTestAccount(store, mnemonic);
      addTestAccount(store, ledger);
      addTestAccount(store, secretKey);
    });

    const accounts = [ledger, secretKey];

    it.each(accounts)("removes $type account", account => {
      store.dispatch(accountsActions.removeAccount(account));

      const remainingAccounts = accounts.filter(acc => acc.address.pkh !== account.address.pkh);
      expect(store.getState().accounts.items).toEqual([mnemonic, ...remainingAccounts]);
    });

    it("removes secret key on removing secret key account", () => {
      const secretKeyAccount2 = mockSecretKeyAccount(5);
      store.dispatch(
        accountsActions.addSecretKey({
          pkh: secretKey.address.pkh,
          encryptedSecretKey: "encryptedSecretKey" as any,
        })
      );
      store.dispatch(
        accountsActions.addSecretKey({
          pkh: secretKeyAccount2.address.pkh,
          encryptedSecretKey: "encryptedSecretKey2" as any,
        })
      );

      store.dispatch(accountsActions.removeAccount(secretKey));

      expect(store.getState().accounts.items).toEqual([mnemonic, ledger]);
      expect(store.getState().accounts.secretKeys).toEqual({
        [secretKeyAccount2.address.pkh]: "encryptedSecretKey2",
      });
    });
  });

  describe("addMnemonicAccounts", () => {
    it("adds mnemonic accounts & encrypted seedphrase to storage", () => {
      const seedFingerprint = "mockPrint1";
      const mockEncrypted = { mock: "encrypted" };
      const restoredAccounts: MnemonicAccount[] = [
        mockImplicitAccount(1, undefined, "mockPrint1") as MnemonicAccount,
        mockImplicitAccount(3, undefined, "mockPrint1") as MnemonicAccount,
      ];

      store.dispatch(
        accountsActions.addMnemonicAccounts({
          seedFingerprint,
          accounts: restoredAccounts,
          encryptedMnemonic: mockEncrypted as any,
        })
      );

      expect(store.getState().accounts.items).toEqual(restoredAccounts);
      expect(store.getState().accounts.seedPhrases).toEqual({
        [seedFingerprint]: mockEncrypted,
      });
    });
  });

  describe("rename account", () => {
    const mnemonic1 = mockMnemonicAccount(1);
    const mnemonic2 = mockMnemonicAccount(2);
    const secretKey = mockSecretKeyAccount(3);
    const ledger = mockLedgerAccount(4);

    beforeEach(() => {
      addTestAccount(store, mnemonic1);
      addTestAccount(store, mnemonic2);
      addTestAccount(store, secretKey);
      addTestAccount(store, ledger);
    });

    it("throws when the new name is empty", () => {
      expect(() =>
        store.dispatch(accountsActions.renameAccount({ account: mnemonic1, newName: "" }))
      ).toThrow("Cannot rename account to an empty name.");
    });

    it("throws when the new name is used by other implicit account", () => {
      expect(() =>
        store.dispatch(accountsActions.renameAccount({ account: mnemonic1, newName: secretKey.label }))
      ).toThrow(
        "Cannot rename account tz1UZFB9kGauB6F5c2gfJo4hVcvrD8MeJ3Vf to Account 4 since the name already exists."
      );
    });

    it("doesn't do anything for non existing account", () => {
      expect(store.getState().accounts.items).toEqual([mnemonic1, mnemonic2, secretKey, ledger]);
      store.dispatch(
        accountsActions.renameAccount({
          account: { ...mnemonic1, label: "non existing account" },
          newName: "new name",
        })
      );
      expect(store.getState().accounts.items).toEqual([mnemonic1, mnemonic2, secretKey, ledger]);
    });

    it("renames mnemonic account", () => {
      store.dispatch(
        accountsActions.renameAccount({ account: mnemonic2, newName: "new mnemonic2 label" })
      );
      expect(
        store.getState().accounts.items.find(account => account.label === mnemonic2.label)
      ).toBeUndefined();
      expect(
        store.getState().accounts.items.find(account => account.label === "new mnemonic2 label")
      ).toEqual({ ...mnemonic2, label: "new mnemonic2 label" });
    });

    it("renames secret key account", () => {
      store.dispatch(
        accountsActions.renameAccount({ account: secretKey, newName: "new secret key label" })
      );
      expect(
        store.getState().accounts.items.find(account => account.label === secretKey.label)
      ).toBeUndefined();
      expect(
        store.getState().accounts.items.find(account => account.label === "new secret key label")
      ).toEqual({ ...secretKey, label: "new secret key label" });
    });

    it("renames ledger account", () => {
      store.dispatch(
        accountsActions.renameAccount({ account: ledger, newName: "new ledger label" })
      );
      expect(
        store.getState().accounts.items.find(account => account.label === ledger.label)
      ).toBeUndefined();
      expect(
        store.getState().accounts.items.find(account => account.label === "new ledger label")
      ).toEqual({ ...ledger, label: "new ledger label" });
    });
  });
});

describe("keyring metadata", () => {
  const account = mockMnemonicAccount(0, { label: "Keyring account" });
  const pkh = account.address.pkh;
  const keyring = {
    keys: [
      { name: "default", scheme: "ed25519" as const, publicKey: "edpk1" },
      { name: "rescue_key", scheme: "slh-dsa-sha2-128s" as const, publicKey: "SLpk1" },
    ],
  };

  beforeEach(() => {
    addTestAccount(store, account);
  });

  it("sets, updates and removes network-scoped keyring metadata of an account", () => {
    expect(store.getState().accounts.keyrings.mainnet?.[pkh]).toBeUndefined();

    store.dispatch(
      accountsActions.setAccountKeyring({ networkName: "mainnet", pkh, keyring })
    );
    expect(store.getState().accounts.keyrings.mainnet?.[pkh]?.keyring).toEqual(
      keyring
    );

    const updated = {
      keys: [
        ...keyring.keys,
        { name: "pq", scheme: "ml-dsa-44" as const, publicKey: "mdpk1" },
      ],
    };
    store.dispatch(
      accountsActions.setAccountKeyring({
        networkName: "mainnet",
        pkh,
        keyring: updated,
      })
    );
    expect(store.getState().accounts.keyrings.mainnet?.[pkh]?.keyring).toEqual(
      updated
    );

    store.dispatch(
      accountsActions.setAccountKeyring({
        networkName: "vnet",
        pkh,
        keyring: { ...keyring, keys: [keyring.keys[0]] },
      })
    );
    expect(store.getState().accounts.keyrings.vnet?.[pkh]?.keyring.keys).toHaveLength(
      1
    );

    store.dispatch(
      accountsActions.removeAccountKeyring({ networkName: "mainnet", pkh })
    );
    expect(store.getState().accounts.keyrings.mainnet?.[pkh]).toBeUndefined();

    expect(() =>
      store.dispatch(
        accountsActions.removeAccountKeyring({
          networkName: "mainnet",
          pkh: "tz1MissingAccount" as any,
        })
      )
    ).not.toThrow();
    expect(() =>
      store.dispatch(
        accountsActions.setAccountKeyring({
          networkName: "mainnet",
          pkh: "tz1MissingAccount" as any,
          keyring,
        })
      )
    ).toThrow("Cannot set the keyring of unknown account tz1MissingAccount.");
  });
  it("stores and removes tza drafts per network", () => {
    const draft = { account: { ...mockSecretKeyAccount(1) } } as any;
    expect(store.getState().accounts.tzaDrafts.mainnet).toBeUndefined();
    store.dispatch(accountsActions.saveTzaDraft({ networkName: "mainnet", draft }));
    expect(store.getState().accounts.tzaDrafts.mainnet).toBe(draft);
    store.dispatch(accountsActions.saveTzaDraft({ networkName: "vnet", draft }));
    expect(store.getState().accounts.tzaDrafts.vnet).toBe(draft);
    store.dispatch(accountsActions.removeTzaDraft({ networkName: "mainnet" }));
    expect(store.getState().accounts.tzaDrafts.mainnet).toBeUndefined();
    expect(store.getState().accounts.tzaDrafts.vnet).toBe(draft);
  });
});

describe("keyring secret keys", () => {
  const pkh = mockImplicitAddress(0).pkh;
  const encryptedSecretKey = { iv: "00", salt: "00", data: "00" };

  it("stores and removes encrypted keyring material per account and key name", () => {
    store.dispatch(
      accountsActions.addKeyringSecretKey({
        networkName: "mainnet",
        pkh,
        keyName: "pq",
        encryptedSecretKey,
      })
    );
    expect(store.getState().accounts.keyringSecretKeys).toEqual({
      mainnet: { [pkh]: { pq: encryptedSecretKey } },
    });

    store.dispatch(
      accountsActions.removeKeyringSecretKey({
        networkName: "mainnet",
        pkh,
        keyName: "pq",
      })
    );
    expect(store.getState().accounts.keyringSecretKeys).toEqual({
      mainnet: { [pkh]: {} },
    });

    store.dispatch(
      accountsActions.removeKeyringSecretKey({
        networkName: "mainnet",
        pkh,
        keyName: "missing",
      })
    );
  });
});

describe("pending keyring secrets", () => {
  const pkh = mockImplicitAddress(0).pkh;
  const encryptedSecretKey = { iv: "00", salt: "00", data: "00" };

  it("stages, promotes and discards secrets per network and account", () => {
    store.dispatch(
      accountsActions.stagePendingKeyringSecret({
        networkName: "mainnet",
        pkh,
        keyName: "added",
        publicKey: "edpk1added",
        encryptedSecretKey,
      })
    );
    store.dispatch(
      accountsActions.stagePendingKeyringSecret({
        networkName: "vnet",
        pkh,
        keyName: "added",
        publicKey: "edpk1added",
        encryptedSecretKey,
      })
    );
    expect(
      store.getState().accounts.pendingKeyringSecrets.mainnet?.[pkh]?.added
    ).toEqual({ publicKey: "edpk1added", encryptedSecretKey });

    store.dispatch(
      accountsActions.promotePendingKeyringSecret({
        networkName: "mainnet",
        pkh,
        keyName: "added",
      })
    );
    expect(
      store.getState().accounts.keyringSecretKeys.mainnet?.[pkh]?.added
    ).toEqual(encryptedSecretKey);
    expect(
      store.getState().accounts.pendingKeyringSecrets.mainnet?.[pkh]?.added
    ).toBeUndefined();
    expect(
      store.getState().accounts.pendingKeyringSecrets.vnet?.[pkh]?.added
    ).toEqual({ publicKey: "edpk1added", encryptedSecretKey });

    store.dispatch(
      accountsActions.discardPendingKeyringSecret({
        networkName: "vnet",
        pkh,
        keyName: "added",
      })
    );
    expect(
      store.getState().accounts.pendingKeyringSecrets.vnet?.[pkh]?.added
    ).toBeUndefined();
  });

  it("removes staged secrets when the account is removed", () => {
    const account = mockSecretKeyAccount(3);
    addTestAccount(store, account);
    store.dispatch(
      accountsActions.stagePendingKeyringSecret({
        networkName: "mainnet",
        pkh: account.address.pkh,
        keyName: "rescue_key",
        publicKey: "SLpk1rescue",
        encryptedSecretKey,
      })
    );

    store.dispatch(accountsActions.removeAccount(account));

    expect(
      store.getState().accounts.pendingKeyringSecrets.mainnet?.[
        account.address.pkh
      ]
    ).toBeUndefined();
  });
});
