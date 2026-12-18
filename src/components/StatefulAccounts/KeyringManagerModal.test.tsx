import {
  type AmamiStore,
  type PreparedTzaAccount,
  type TzaAccountMaterial,
  generateTzaAccountMaterial,
  makeStore,
  prepareTzaAccount,
  savePreparedTzaAccount,
} from "@amami/state";
import { decrypt } from "@amami/crypto";

import { KeyringManagerModal } from "./KeyringManagerModal";
import {
  act,
  render,
  screen,
  userEvent,
  waitFor,
} from "../../mocks/testUtils";

vi.mock("@amami/tezos", async () => ({
  ...(await vi.importActual("@amami/tezos")),
  submitKeyringChangeOperation: vi.fn().mockResolvedValue({ opHash: "ooKeyring" }),
  waitForViennaOperation: vi.fn().mockResolvedValue(undefined),
}));

import { submitKeyringChangeOperation, waitForViennaOperation } from "@amami/tezos";

const PASSWORD = "password123";
let material: TzaAccountMaterial;
let prepared: PreparedTzaAccount;

beforeAll(async () => {
  material = await generateTzaAccountMaterial();
  prepared = await prepareTzaAccount({
    material,
    label: "Stateful Account",
    password: PASSWORD,
  });
});

const setupStore = async (): Promise<AmamiStore> => {
  const store = makeStore();
  await store.dispatch(savePreparedTzaAccount(prepared) as any);
  return store;
};

beforeEach(() => {
  vi.mocked(submitKeyringChangeOperation).mockClear();
  vi.mocked(submitKeyringChangeOperation).mockResolvedValue({ opHash: "ooKeyring" } as any);
  vi.mocked(waitForViennaOperation).mockClear();
  vi.mocked(waitForViennaOperation).mockResolvedValue(undefined);
});

describe("<KeyringManagerModal />", () => {
  it("adds and removes a key while updating encrypted keyring secrets", async () => {
    const user = userEvent.setup();
    const store = await setupStore();
    render(<KeyringManagerModal account={prepared.account} />, { store });

    expect(screen.getByTestId("keyring-key-default")).toBeInTheDocument();
    expect(screen.getByTestId("keyring-key-rescue_key")).toBeInTheDocument();
    expect(
      screen.queryByTestId("remove-keyring-key-default")
    ).not.toBeInTheDocument();
    expect(
      screen.queryByTestId("remove-keyring-key-rescue_key")
    ).not.toBeInTheDocument();

    await act(() => user.type(screen.getByTestId("keyring-key-name"), "second"));
    await act(() => user.tab());
    await act(() =>
      user.type(screen.getByTestId("keyring-key-password"), PASSWORD)
    );
    await act(() => user.tab());
    await waitFor(() =>
      expect(screen.getByTestId("add-keyring-key-submit")).toBeEnabled()
    );
    await act(() => user.click(screen.getByTestId("add-keyring-key-submit")));

    await waitFor(() =>
      expect(submitKeyringChangeOperation).toHaveBeenCalledWith(
        expect.objectContaining({
          source: material.address,
          change: expect.objectContaining({
            kind: "add_key",
            key: expect.objectContaining({
              name: "second",
              scheme: "ed25519",
            }),
          }),
        })
      )
    );
    await waitFor(() => {
      const addedAccount = store.getState().accounts.items[0];
      expect(
        addedAccount.keyring?.keys.find(key => key.name === "second")
      ).toBeDefined();
      expect(addedAccount.keyring?.keys[0].name).toBe("second");
      expect(
        store.getState().accounts.keyringSecretKeys[material.address].second
      ).toBeDefined();
    });
    const addedSecret =
      store.getState().accounts.keyringSecretKeys[material.address]!.second!;
    expect(await decrypt(addedSecret, PASSWORD)).toMatch(/^edsk/);

    await act(() => user.click(screen.getByTestId("remove-keyring-key-second")));
    await act(() =>
      user.type(screen.getByTestId("keyring-confirm-password"), PASSWORD)
    );
    await act(() => user.tab());
    await waitFor(() =>
      expect(
        screen.getByTestId("remove-keyring-key-confirmation-confirm")
      ).toBeEnabled()
    );
    await act(() =>
      user.click(screen.getByTestId("remove-keyring-key-confirmation-confirm"))
    );

    await waitFor(() =>
      expect(submitKeyringChangeOperation).toHaveBeenCalledWith(
        expect.objectContaining({
          change: { kind: "remove_key", keyName: "second" },
        })
      )
    );
    await waitFor(() => {
      const updatedAccount = store.getState().accounts.items[0];
      expect(
        updatedAccount.keyring?.keys.find(key => key.name === "second")
      ).toBeUndefined();
      expect(
        store.getState().accounts.keyringSecretKeys[material.address].second
      ).toBeUndefined();
    });
  });

  it("exports the account rescue key as an encrypted offline JSON backup", async () => {
    const user = userEvent.setup();
    const store = await setupStore();
    render(<KeyringManagerModal account={prepared.account} />, { store });

    await act(() =>
      user.type(screen.getByTestId("rescue-master-password"), PASSWORD)
    );
    await act(() =>
      user.type(screen.getByTestId("rescue-export-password"), "export-password")
    );
    await act(() => user.tab());
    await waitFor(() =>
      expect(screen.getByTestId("export-rescue-key")).toBeEnabled()
    );
    await act(() => user.click(screen.getByTestId("export-rescue-key")));

    const output = await screen.findByTestId("rescue-key-export-json");
    const exported = JSON.parse((output as HTMLTextAreaElement).value);
    const rescueKey = material.keys.find(key => key.name === "rescue_key")!;
    expect(exported).toEqual(
      expect.objectContaining({
        version: 1,
        scheme: "slh-dsa-sha2-128s",
        publicKey: rescueKey.publicKey,
        encryptedSecretKey: expect.objectContaining({
          iv: expect.any(String),
          salt: expect.any(String),
          data: expect.any(String),
        }),
      })
    );
    expect(exported.label).toBe("Stateful Account rescue key");
    expect(screen.getByTestId("download-rescue-key")).toHaveAttribute(
      "download",
      "AmamiRescueKey.json"
    );
  });

  it("rotates the rescue key with set_keys", async () => {
    const user = userEvent.setup();
    const store = await setupStore();
    render(<KeyringManagerModal account={prepared.account} />, { store });

    const oldRescueKey = material.keys.find(key => key.name === "rescue_key")!;
    await act(() => user.click(screen.getByTestId("rotate-rescue-key")));
    await act(() =>
      user.type(screen.getByTestId("keyring-confirm-password"), PASSWORD)
    );
    await act(() => user.tab());
    await waitFor(() =>
      expect(
        screen.getByTestId("rotate-rescue-key-confirmation-confirm")
      ).toBeEnabled()
    );
    await act(() =>
      user.click(screen.getByTestId("rotate-rescue-key-confirmation-confirm"))
    );

    await waitFor(() =>
      expect(submitKeyringChangeOperation).toHaveBeenCalledWith(
        expect.objectContaining({
          change: expect.objectContaining({
            kind: "set_keys",
            keys: expect.arrayContaining([
              expect.objectContaining({ name: "default" }),
              expect.objectContaining({ name: "rescue_key" }),
            ]),
          }),
        })
      )
    );
    await waitFor(() => {
      const rescueKey = store
        .getState()
        .accounts.items[0]
        .keyring?.keys.find(key => key.name === "rescue_key");
      expect(rescueKey?.publicKey).not.toBe(oldRescueKey.publicKey);
      expect(rescueKey?.publicKey).toMatch(/^SLpk/);
    });
    const newRescueSecret =
      store.getState().accounts.keyringSecretKeys[material.address]!.rescue_key!;
    expect(await decrypt(newRescueSecret, PASSWORD)).toMatch(/^SLsk/);
  });

  it("rotates the default key to a fresh ML-DSA-44 key", async () => {
    const user = userEvent.setup();
    const store = await setupStore();
    const oldDefault = material.keys.find(key => key.name === "default")!;
    render(<KeyringManagerModal account={prepared.account} />, { store });

    await act(() => user.click(screen.getByTestId("rotate-default-key")));
    await act(() =>
      user.type(screen.getByTestId("keyring-confirm-password"), PASSWORD)
    );
    await act(() => user.tab());
    await waitFor(() =>
      expect(
        screen.getByTestId("rotate-default-key-confirmation-confirm")
      ).toBeEnabled()
    );
    await act(() =>
      user.click(screen.getByTestId("rotate-default-key-confirmation-confirm"))
    );

    await waitFor(
      () =>
        expect(submitKeyringChangeOperation).toHaveBeenCalledWith(
          expect.objectContaining({
            change: expect.objectContaining({
              kind: "set_keys",
              keys: expect.arrayContaining([
                expect.objectContaining({
                  name: "default",
                  scheme: "ml-dsa-44",
                }),
              ]),
            }),
          })
        ),
      { timeout: 10_000 }
    );
    await waitFor(() => {
      const account = store.getState().accounts.items[0];
      const defaultKey = account.keyring?.keys.find(
        key => key.name === "default"
      );
      expect(defaultKey?.scheme).toBe("ml-dsa-44");
      expect(defaultKey?.publicKey).not.toBe(oldDefault.publicKey);
      expect(defaultKey?.publicKey).toMatch(/^mdpk/);
    }, { timeout: 10_000 });
    const newDefaultSecret =
      store.getState().accounts.keyringSecretKeys[material.address]!.default!;
    expect(await decrypt(newDefaultSecret, PASSWORD)).toMatch(/^mdsk/);
  });

  it("rotates the default key to SLH-DSA and removes the old default", async () => {
    const user = userEvent.setup();
    const store = await setupStore();
    const oldDefault = material.keys.find(key => key.name === "default")!;
    render(<KeyringManagerModal account={prepared.account} />, { store });

    await act(() => user.click(screen.getByTestId("rotate-default-key-scheme-input")));
    await act(() =>
      user.click(screen.getByText("SLH-DSA-SHA2-128s (maximum security)"))
    );
    await act(() => user.click(screen.getByTestId("rotate-default-key")));
    await act(() =>
      user.type(screen.getByTestId("keyring-confirm-password"), PASSWORD)
    );
    await act(() => user.tab());
    await waitFor(() =>
      expect(
        screen.getByTestId("rotate-default-key-confirmation-confirm")
      ).toBeEnabled()
    );
    await act(() =>
      user.click(screen.getByTestId("rotate-default-key-confirmation-confirm"))
    );

    await waitFor(
      () =>
        expect(submitKeyringChangeOperation).toHaveBeenCalledWith(
          expect.objectContaining({
            signer: expect.objectContaining({
              keyName: "default",
              scheme: "ml-dsa-44",
            }),
          change: expect.objectContaining({
            kind: "set_keys",
            keys: expect.arrayContaining([
              expect.objectContaining({
                name: "default",
                scheme: "slh-dsa-sha2-128s",
              }),
              expect.objectContaining({
                name: "rescue_key",
                scheme: "slh-dsa-sha2-128s",
              }),
            ]),
          }),
        })
        ),
      { timeout: 10_000 }
    );
    await waitFor(() => expect(waitForViennaOperation).toHaveBeenCalled());
    await waitFor(() => {
      const account = store.getState().accounts.items[0];
      const defaultKey = account.keyring?.keys.find(
        key => key.name === "default"
      );
      expect(defaultKey?.scheme).toBe("slh-dsa-sha2-128s");
      expect(defaultKey?.publicKey).not.toBe(oldDefault.publicKey);
      expect(defaultKey?.publicKey).toMatch(/^SLpk/);
    }, { timeout: 10_000 });
    const newDefaultSecret =
      store.getState().accounts.keyringSecretKeys[material.address]!.default!;
    expect(await decrypt(newDefaultSecret, PASSWORD)).toMatch(/^SLsk/);
  });
});
