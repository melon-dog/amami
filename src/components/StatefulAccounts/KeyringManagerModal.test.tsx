import {
  type AmamiStore,
  type PreparedTzaAccount,
  type TzaAccountMaterial,
  accountsActions,
  generateViennaKeyMaterial,
  makeStore,
  mockToast,
  prepareTzaAccount,
  savePreparedTzaAccount,
} from "@amami/state";
import { decrypt } from "@amami/crypto";
import {
  type AccountKeyScheme,
  deriveRescueKey,
  encodePublicKey,
  encodeSecretKey,
} from "@amami/pq-crypto";

import { KEYRING_BACKUP_NOTICE } from "./keyringBackupNotice";
import { KeyringManagerModal } from "./KeyringManagerModal";
import {
  act,
  fireEvent,
  render,
  screen,
  userEvent,
  waitFor,
  within,
} from "../../mocks/testUtils";

const syncAccountKeyringMock = vi.hoisted(() => vi.fn());
let currentStore: AmamiStore | undefined;
vi.mock("@amami/state", async () => ({
  ...(await vi.importActual("@amami/state")),
  useSyncAccountKeyring: () => syncAccountKeyringMock,
}));

vi.mock("@amami/tezos", async () => ({
  ...(await vi.importActual("@amami/tezos")),
  submitKeyringChangeOperation: vi.fn().mockResolvedValue({ opHash: "ooKeyring" }),
  waitForViennaOperation: vi.fn().mockResolvedValue(undefined),
}));

import {
  deriveTzaAddress,
  submitKeyringChangeOperation,
  waitForViennaOperation,
} from "@amami/tezos";

const PASSWORD = "password123";
let material: TzaAccountMaterial;
let prepared: PreparedTzaAccount;

beforeAll(async () => {
  // The manager must work with any keyring composition. Use a two-key keyring
  // (ML-DSA-44 default + rescue) so the scheme rows stay distinguishable; the
  // generated default keyring is covered by the viennaAccount tests.
  const keys = [
    await generateViennaKeyMaterial("default", "ml-dsa-44"),
    await generateViennaKeyMaterial("rescue_key", "slh-dsa-sha2-128s"),
  ];
  const salt = new Uint8Array(16).fill(1);
  material = {
    salt,
    keys,
    address: deriveTzaAddress(
      keys.map(({ name, publicKey }) => ({ name, publicKey })),
      salt
    ),
  };
  prepared = await prepareTzaAccount({
    material,
    label: "Stateful Account",
    password: PASSWORD,
  });
});

const setupStore = async (): Promise<AmamiStore> => {
  const store = makeStore();
  await store.dispatch(savePreparedTzaAccount(prepared, "mainnet") as any);
  currentStore = store;
  return store;
};

const keyringOf = (store: AmamiStore) =>
  store.getState().accounts.keyrings.mainnet?.[material.address]?.keyring;
const secretsOf = (store: AmamiStore) => {
  const secrets =
    store.getState().accounts.keyringSecretKeys.mainnet?.[material.address];
  if (!secrets) {
    throw new Error("Missing keyring secrets");
  }
  return secrets;
};

beforeEach(() => {
  mockToast.mockClear();
  syncAccountKeyringMock.mockReset();
  syncAccountKeyringMock.mockImplementation(
    async (account: any, network: any) => {
      const cached =
        currentStore?.getState().accounts.keyrings[network.name]?.[
          account.address.pkh
        ]?.keyring;
      if (!cached) {
        return { status: "legacy", account };
      }
      return {
        status: "synced",
        keyring: cached,
        account: { ...account, keyring: cached },
      };
    }
  );
  vi.mocked(submitKeyringChangeOperation).mockClear();
  vi.mocked(submitKeyringChangeOperation).mockResolvedValue({ opHash: "ooKeyring" } as any);
  vi.mocked(waitForViennaOperation).mockClear();
  vi.mocked(waitForViennaOperation).mockResolvedValue(undefined);
});

const renderModal = async (store: AmamiStore) => {
  render(<KeyringManagerModal account={prepared.account} />, { store });
  await waitFor(() =>
    expect(
      screen.queryByTestId("keyring-sync-loading")
    ).not.toBeInTheDocument()
  );
};

const confirmPassword = async (
  user: ReturnType<typeof userEvent.setup>,
  testId: string,
  requiresBackup: boolean
) => {
  const confirmation = screen.getByTestId(testId);
  expect(confirmation.closest("dialog")).toHaveAttribute("open");
  if (requiresBackup) {
    expect(screen.getByTestId("keyring-backup-reminder")).toHaveTextContent(
      KEYRING_BACKUP_NOTICE
    );
  } else {
    expect(
      screen.queryByTestId("keyring-backup-reminder")
    ).not.toBeInTheDocument();
  }
  expect(screen.getByTestId("keyring-scheme-list")).toBeInTheDocument();
  await act(() =>
    user.type(screen.getByTestId("keyring-confirm-password"), PASSWORD)
  );
  await act(() => user.tab());
  await waitFor(() =>
    expect(screen.getByTestId(`${testId}-confirm`)).toBeEnabled()
  );
  await act(() => user.click(screen.getByTestId(`${testId}-confirm`)));
  await waitFor(() =>
    expect(screen.queryByTestId(testId)).not.toBeInTheDocument()
  );
};

const addSchemeKey = async (
  user: ReturnType<typeof userEvent.setup>,
  scheme: AccountKeyScheme
) => {
  await act(() =>
    user.click(screen.getByTestId(`add-keyring-scheme-${scheme}`))
  );
  await waitFor(() =>
    expect(screen.getByTestId("add-keyring-key-confirmation")).toBeInTheDocument()
  );
  const confirmation = screen.getByTestId("add-keyring-key-confirmation");
  expect(
    within(confirmation).getByText(`Add a ${scheme} key?`)
  ).toBeInTheDocument();
  expect(
    within(confirmation).getByText(
      "The key is generated locally and added to your account's keyring. You can sign with it or make it the default key later."
    )
  ).toBeInTheDocument();
  await confirmPassword(user, "add-keyring-key-confirmation", true);
};

describe("<KeyringManagerModal />", () => {
  it("adds a scheme key without asking for a name and removes it", async () => {
    const user = userEvent.setup();
    const store = await setupStore();
    await renderModal(store);

    expect(screen.getByRole("heading", { name: "Signing keys" })).toHaveClass(
      "uppercase"
    );
    expect(screen.getByRole("heading", { name: "Rescue key" })).toHaveClass(
      "uppercase"
    );
    expect(
      screen.getByText(/Never signs operations and cannot be removed/)
    ).toBeInTheDocument();
    expect(screen.getByTestId("keyring-scheme-list").parentElement).toHaveClass(
      "ps-3"
    );
    expect(
      screen.getByTestId("keyring-key-rescue_key").parentElement
    ).toHaveClass("ps-3");
    const defaultRow = screen.getByTestId("keyring-scheme-ml-dsa-44");
    expect(defaultRow).toHaveTextContent("default");
    expect(defaultRow).toHaveClass("border-be", "border-border");
    expect(defaultRow).not.toHaveClass("border-primary", "bg-primary/5");
    expect(within(defaultRow).getByText("default")).toHaveClass(
      "text-success-light"
    );
    expect(
      screen.getByTestId("keyring-scheme-slh-dsa-sha2-128s")
    ).not.toHaveTextContent("recommended");
    expect(screen.getByTestId("keyring-scheme-slh-dsa-sha2-128s")).not.toHaveTextContent(
      "recommended"
    );
    expect(screen.getByTestId("keyring-scheme-slh-dsa-sha2-128s")).toHaveClass(
      "border-be",
      "border-border"
    );
    expect(screen.getByTestId("keyring-scheme-slh-dsa-sha2-128s")).not.toHaveClass(
      "hover:bg-surface/40"
    );
    expect(
      within(screen.getByTestId("keyring-scheme-slh-dsa-sha2-128s")).getByText(
        "SLH-DSA-SHA2-128s (tz6)"
      )
    ).toHaveClass("text-xs");
    expect(screen.getByTestId("keyring-scheme-slh-dsa-sha2-128s")).not.toHaveTextContent(
      "slh-dsa-sha2-128s (tz6) slh-dsa-sha2-128s"
    );
    expect(
      screen.getByTestId("keyring-scheme-slh-dsa-sha2-128s").querySelector(".opacity-25")
    ).toBeInTheDocument();
    expect(screen.getByTestId("add-keyring-scheme-slh-dsa-sha2-128s")).not.toHaveClass(
      "opacity-25"
    );
    const rescueRow = screen.getByTestId("keyring-key-rescue_key");
    expect(rescueRow).not.toHaveClass("rounded-md", "border", "bg-surface/60");
    expect(rescueRow).toHaveTextContent("SLH-DSA-SHA2-128s (tz6)");
    expect(rescueRow).not.toHaveTextContent("rescue_key");
    expect(within(rescueRow).getByTestId("rotate-rescue-key")).toBeInTheDocument();
    expect(screen.queryByTestId("add-keyring-scheme-ml-dsa-44")).not.toBeInTheDocument();
    expect(screen.queryByTestId("set-default-keyring-key-rescue_key")).not.toBeInTheDocument();
    expect(screen.queryByTestId("remove-keyring-key-rescue_key")).not.toBeInTheDocument();

    await addSchemeKey(user, "slh-dsa-sha2-128s");

    expect(submitKeyringChangeOperation).toHaveBeenLastCalledWith(
      expect.objectContaining({
        source: material.address,
        change: expect.objectContaining({
          kind: "add_key",
          key: expect.objectContaining({
            name: "slh-dsa-sha2-128s",
            scheme: "slh-dsa-sha2-128s",
            publicKey: expect.stringMatching(/^SLpk/),
          }),
        }),
      })
    );
    expect(keyringOf(store)?.keys.find(key => key.name === "slh-dsa-sha2-128s")).toBeDefined();
    expect(
      screen.getByTestId("keyring-scheme-slh-dsa-sha2-128s").querySelector(".opacity-25")
    ).not.toBeInTheDocument();
    expect(screen.getByTestId("remove-keyring-key-slh-dsa-sha2-128s")).toHaveClass(
      "text-danger-light"
    );
    expect(screen.getByTestId("remove-keyring-key-slh-dsa-sha2-128s")).not.toHaveClass(
      "bg-warning"
    );
    expect(screen.getByTestId("set-default-keyring-key-slh-dsa-sha2-128s")).toHaveClass(
      "text-success-light"
    );
    expect(screen.getByTestId("set-default-keyring-key-slh-dsa-sha2-128s")).not.toHaveClass(
      "bg-success/10"
    );
    expect(secretsOf(store)["slh-dsa-sha2-128s"]).toBeDefined();
    expect(await decrypt(secretsOf(store)["slh-dsa-sha2-128s"]!, PASSWORD)).toMatch(/^SLsk/);
    expect(mockToast).toHaveBeenCalledWith(
      expect.objectContaining({
        description: expect.stringContaining(
          `slh-dsa-sha2-128s key added to keyring. ${KEYRING_BACKUP_NOTICE}`
        ),
        status: "success",
      })
    );

    await act(() => user.click(screen.getByTestId("remove-keyring-key-slh-dsa-sha2-128s")));
    await waitFor(() =>
      expect(screen.getByTestId("remove-keyring-key-confirmation")).toBeInTheDocument()
    );
    await confirmPassword(user, "remove-keyring-key-confirmation", false);

    await waitFor(() =>
      expect(submitKeyringChangeOperation).toHaveBeenLastCalledWith(
        expect.objectContaining({
          change: { kind: "remove_key", keyName: "slh-dsa-sha2-128s" },
        })
      )
    );
    expect(keyringOf(store)?.keys.find(key => key.name === "slh-dsa-sha2-128s")).toBeUndefined();
    expect(secretsOf(store)["slh-dsa-sha2-128s"]).toBeUndefined();
    await waitFor(() =>
      expect(mockToast).toHaveBeenCalledWith(
        expect.objectContaining({
          description: "Key removed from keyring.",
          status: "success",
        })
      )
    );
  });

  it("opens a password modal for keyring actions and cancels without mutating", async () => {
    const user = userEvent.setup();
    const store = await setupStore();
    await renderModal(store);

    await act(() =>
      user.click(screen.getByTestId("add-keyring-scheme-slh-dsa-sha2-128s"))
    );
    const firstModal = await screen.findByTestId("add-keyring-key-confirmation");
    expect(firstModal.closest("dialog")).toHaveAttribute("open");
    expect(
      within(firstModal).queryByRole("button", { name: "Cancel" })
    ).not.toBeInTheDocument();
    await act(() =>
      user.click(within(firstModal).getByRole("button", { name: "Close" }))
    );
    await waitFor(() =>
      expect(
        screen.queryByTestId("add-keyring-key-confirmation")
      ).not.toBeInTheDocument()
    );
    expect(submitKeyringChangeOperation).not.toHaveBeenCalled();

    await act(() =>
      user.click(screen.getByTestId("add-keyring-scheme-slh-dsa-sha2-128s"))
    );
    const secondModal = await screen.findByTestId("add-keyring-key-confirmation");
    fireEvent(
      secondModal.closest("dialog")!,
      new Event("cancel", { cancelable: true })
    );
    await waitFor(() =>
      expect(
        screen.queryByTestId("add-keyring-key-confirmation")
      ).not.toBeInTheDocument()
    );
    expect(submitKeyringChangeOperation).not.toHaveBeenCalled();

    await act(() =>
      user.click(screen.getByTestId("add-keyring-scheme-slh-dsa-sha2-128s"))
    );
    await screen.findByTestId("add-keyring-key-confirmation");
    fireEvent.click(
      screen.getByTestId("add-keyring-key-confirmation-positioner")
    );
    await waitFor(() =>
      expect(
        screen.queryByTestId("add-keyring-key-confirmation")
      ).not.toBeInTheDocument()
    );
    expect(submitKeyringChangeOperation).not.toHaveBeenCalled();
    expect(keyringOf(store)?.keys.find(key => key.name === "slh-dsa-sha2-128s")).toBeUndefined();
  });

  it("closes the password modal with the browser back button without mutating", async () => {
    const user = userEvent.setup();
    const store = await setupStore();
    await renderModal(store);

    await act(() =>
      user.click(screen.getByTestId("add-keyring-scheme-slh-dsa-sha2-128s"))
    );
    await screen.findByTestId("add-keyring-key-confirmation");
    await waitFor(() =>
      expect(window.history.state?.__amamiModal).toBeDefined()
    );

    await act(async () => {
      window.history.back();
    });
    await waitFor(() =>
      expect(
        screen.queryByTestId("add-keyring-key-confirmation")
      ).not.toBeInTheDocument()
    );
    expect(submitKeyringChangeOperation).not.toHaveBeenCalled();
    expect(keyringOf(store)?.keys.find(key => key.name === "slh-dsa-sha2-128s")).toBeUndefined();
  });

  it("truncates displayed public keys in scheme rows and Other keys while copying the full key", async () => {
    const user = userEvent.setup();
    const store = await setupStore();
    const defaultKey = material.keys.find(key => key.name === "default")!;
    const legacyPublicKey =
      "edpkvGfYw3LyB1UcCahKQk4rF2tvbMUk8GFiTuMjL75uGXrpvKXhjn";
    const cached = keyringOf(store)!;
    store.dispatch(
      accountsActions.setAccountKeyring({
        networkName: "mainnet",
        pkh: material.address,
        keyring: {
          keys: [
            ...cached.keys,
            { name: "legacy", scheme: "ed25519", publicKey: legacyPublicKey },
          ],
        },
      })
    );
    currentStore = store;
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText },
    });
    await renderModal(store);

    const schemeRow = screen.getByTestId("keyring-scheme-ml-dsa-44");
    expect(schemeRow).toHaveTextContent(defaultKey.publicKey);
    const schemeKey = within(schemeRow).getByTitle(defaultKey.publicKey);
    expect(schemeKey).toHaveClass("inline-full");
    expect(within(schemeKey).getByText(defaultKey.publicKey)).toHaveClass(
      "flex-1",
      "truncate",
      "min-inline-0"
    );
    await act(() =>
      user.click(
        within(schemeRow).getByRole("button", {
          name: "Copy public key of default",
        })
      )
    );
    expect(writeText).toHaveBeenCalledWith(defaultKey.publicKey);

    const legacyRow = screen.getByTestId("keyring-key-legacy");
    expect(legacyRow).toHaveTextContent(legacyPublicKey);
    const legacyKey = within(legacyRow).getByTitle(legacyPublicKey);
    expect(legacyKey).toHaveClass("inline-full");
    expect(screen.getByTestId("keyring-other-keys")).toHaveClass("gap-3");
  });

  it("sets an existing scheme key as default and keeps the previous default under its scheme", async () => {
    const user = userEvent.setup();
    const store = await setupStore();
    await renderModal(store);

    const oldDefault = keyringOf(store)!.keys.find(key => key.name === "default")!;
    const oldDefaultSecret = material.keys.find(key => key.name === "default")!.secretKey;
    await addSchemeKey(user, "slh-dsa-sha2-128s");
    const addedEntry = keyringOf(store)!.keys.find(key => key.name === "slh-dsa-sha2-128s")!;
    const addedSecret = await decrypt(secretsOf(store)["slh-dsa-sha2-128s"]!, PASSWORD);

    await act(() =>
      user.click(screen.getByTestId("set-default-keyring-key-slh-dsa-sha2-128s"))
    );
    await waitFor(() =>
      expect(
        screen.getByTestId("set-default-keyring-key-confirmation")
      ).toBeInTheDocument()
    );
    expect(
      within(screen.getByTestId("set-default-keyring-key-confirmation")).getByText(
        "Make slh-dsa-sha2-128s the default signing key?"
      )
    ).toBeInTheDocument();
    await confirmPassword(user, "set-default-keyring-key-confirmation", false);

    await waitFor(() =>
      expect(submitKeyringChangeOperation).toHaveBeenLastCalledWith(
        expect.objectContaining({
          keyring: expect.objectContaining({
            keys: expect.arrayContaining([
              expect.objectContaining({ name: "slh-dsa-sha2-128s" }),
            ]),
          }),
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
                publicKey: addedEntry.publicKey,
              }),
              expect.objectContaining({
                name: "ml-dsa-44",
                scheme: "ml-dsa-44",
                publicKey: oldDefault.publicKey,
              }),
              expect.objectContaining({
                name: "rescue_key",
                scheme: "slh-dsa-sha2-128s",
              }),
            ]),
          }),
        })
      )
    );

    const updated = keyringOf(store)!;
    expect(updated.keys.find(key => key.name === "default")).toEqual({
      name: "default",
      scheme: "slh-dsa-sha2-128s",
      publicKey: addedEntry.publicKey,
    });
    expect(updated.keys.find(key => key.name === "ml-dsa-44")).toEqual({
      name: "ml-dsa-44",
      scheme: "ml-dsa-44",
      publicKey: oldDefault.publicKey,
    });
    expect(updated.keys.find(key => key.name === "slh-dsa-sha2-128s")).toBeUndefined();
    expect(updated.keys.find(key => key.name === "rescue_key")).toBeDefined();
    expect(await decrypt(secretsOf(store).default!, PASSWORD)).toBe(addedSecret);
    expect(await decrypt(secretsOf(store)["ml-dsa-44"]!, PASSWORD)).toBe(
      oldDefaultSecret
    );
    expect(secretsOf(store)["slh-dsa-sha2-128s"]).toBeUndefined();
    await waitFor(() =>
      expect(mockToast).toHaveBeenCalledWith(
        expect.objectContaining({
          description: "Key set as default.",
          status: "success",
        })
      )
    );
    expect(screen.getByTestId("keyring-scheme-slh-dsa-sha2-128s")).toHaveTextContent(
      "default"
    );
    expect(screen.getByTestId("set-default-keyring-key-ml-dsa-44")).toBeInTheDocument();
  });

  it("discards staged secrets and keeps the keyring when default swap injection fails", async () => {
    const user = userEvent.setup();
    const store = await setupStore();
    await renderModal(store);
    await addSchemeKey(user, "slh-dsa-sha2-128s");
    const before = keyringOf(store);
    vi.mocked(submitKeyringChangeOperation).mockRejectedValueOnce(
      new Error("RPC unavailable")
    );

    await act(() =>
      user.click(screen.getByTestId("set-default-keyring-key-slh-dsa-sha2-128s"))
    );
    await waitFor(() =>
      expect(
        screen.getByTestId("set-default-keyring-key-confirmation")
      ).toBeInTheDocument()
    );
    await act(() =>
      user.type(screen.getByTestId("keyring-confirm-password"), PASSWORD)
    );
    await act(() => user.tab());
    await waitFor(() =>
      expect(
        screen.getByTestId("set-default-keyring-key-confirmation-confirm")
      ).toBeEnabled()
    );
    await act(() =>
      user.click(screen.getByTestId("set-default-keyring-key-confirmation-confirm"))
    );

    await waitFor(() =>
      expect(mockToast).toHaveBeenCalledWith(
        expect.objectContaining({ status: "error" })
      )
    );
    expect(
      screen.getByTestId("set-default-keyring-key-confirmation")
    ).toBeInTheDocument();
    expect(keyringOf(store)).toEqual(before);
    expect(
      store.getState().accounts.pendingKeyringSecrets.mainnet?.[
        material.address
      ]
    ).toEqual({});
    expect(screen.getByTestId("keyring-scheme-ml-dsa-44")).toHaveTextContent(
      "default"
    );
  });

  it("keeps both staged secrets pending when set_keys inclusion is ambiguous", async () => {
    const user = userEvent.setup();
    const store = await setupStore();
    await renderModal(store);
    await addSchemeKey(user, "slh-dsa-sha2-128s");
    const oldDefault = material.keys.find(key => key.name === "default")!;
    const addedEntry = keyringOf(store)!.keys.find(
      key => key.name === "slh-dsa-sha2-128s"
    )!;
    const before = keyringOf(store);
    vi.mocked(waitForViennaOperation).mockRejectedValueOnce(
      new Error("Inclusion timeout")
    );

    await act(() =>
      user.click(screen.getByTestId("set-default-keyring-key-slh-dsa-sha2-128s"))
    );
    await waitFor(() =>
      expect(
        screen.getByTestId("set-default-keyring-key-confirmation")
      ).toBeInTheDocument()
    );
    await act(() =>
      user.type(screen.getByTestId("keyring-confirm-password"), PASSWORD)
    );
    await act(() => user.tab());
    await waitFor(() =>
      expect(
        screen.getByTestId("set-default-keyring-key-confirmation-confirm")
      ).toBeEnabled()
    );
    await act(() =>
      user.click(
        screen.getByTestId("set-default-keyring-key-confirmation-confirm")
      )
    );

    await waitFor(() =>
      expect(mockToast).toHaveBeenCalledWith(
        expect.objectContaining({ status: "error" })
      )
    );
    const pending =
      store.getState().accounts.pendingKeyringSecrets.mainnet?.[
        material.address
      ];
    expect(pending?.default?.publicKey).toBe(addedEntry.publicKey);
    expect(pending?.["ml-dsa-44"]?.publicKey).toBe(oldDefault.publicKey);
    expect(keyringOf(store)).toEqual(before);
  });

  it("disables keyring mutations for Ledger accounts", async () => {
    const store = await setupStore();
    const ledgerAccount = { ...prepared.account, type: "ledger" } as any;
    render(<KeyringManagerModal account={ledgerAccount} />, { store });

    await waitFor(() =>
      expect(
        screen.queryByTestId("keyring-sync-loading")
      ).not.toBeInTheDocument()
    );
    expect(screen.getByTestId("ledger-keyring-readonly")).toBeInTheDocument();
    expect(screen.getByTestId("add-keyring-scheme-slh-dsa-sha2-128s")).toBeDisabled();
    expect(screen.getByTestId("rotate-rescue-key")).toBeDisabled();
  });

  it("rotates the rescue key with a custom key", async () => {
    const user = userEvent.setup();
    const store = await setupStore();
    await renderModal(store);
    const pair = deriveRescueKey({ seed: new Uint8Array(32).fill(5) });
    const secretKey = encodeSecretKey("slh-dsa-sha2-128s", {
      sk: pair.secretKey,
      pk: pair.publicKey,
    });
    const publicKey = encodePublicKey("slh-dsa-sha2-128s", pair.publicKey);

    await act(() => user.click(screen.getByTestId("rotate-rescue-key")));
    await waitFor(() =>
      expect(
        screen.getByTestId("rotate-rescue-key-confirmation")
      ).toBeInTheDocument()
    );
    await act(() => user.click(screen.getByTestId("rescue-key-source-custom")));
    await act(() =>
      user.type(screen.getByTestId("custom-rescue-key-input"), secretKey)
    );
    await confirmPassword(user, "rotate-rescue-key-confirmation", true);

    await waitFor(() =>
      expect(submitKeyringChangeOperation).toHaveBeenLastCalledWith(
        expect.objectContaining({
          change: expect.objectContaining({
            kind: "set_keys",
            keys: expect.arrayContaining([
              expect.objectContaining({
                name: "rescue_key",
                publicKey,
              }),
            ]),
          }),
        })
      )
    );
  });

  it("rotates the rescue key with set_keys", async () => {
    const user = userEvent.setup();
    const store = await setupStore();
    await renderModal(store);

    const oldRescueKey = material.keys.find(key => key.name === "rescue_key")!;
    await act(() => user.click(screen.getByTestId("rotate-rescue-key")));
    await waitFor(() =>
      expect(
        screen.getByTestId("rotate-rescue-key-confirmation")
      ).toBeInTheDocument()
    );
    expect(
      within(screen.getByTestId("rotate-rescue-key-confirmation")).getByText(
        "Replace the rescue key?"
      )
    ).toBeInTheDocument();
    expect(
      within(screen.getByTestId("rotate-rescue-key-confirmation")).getByText(
        "Your other keys stay unchanged. The rescue key is only used to recover funds if a signing scheme is deprecated."
      )
    ).toBeInTheDocument();
    await confirmPassword(user, "rotate-rescue-key-confirmation", true);

    await waitFor(() =>
      expect(submitKeyringChangeOperation).toHaveBeenLastCalledWith(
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
      const rescueKey = keyringOf(store)?.keys.find(
        key => key.name === "rescue_key"
      );
      expect(rescueKey?.publicKey).not.toBe(oldRescueKey.publicKey);
      expect(rescueKey?.publicKey).toMatch(/^SLpk/);
    });
    expect(await decrypt(secretsOf(store).rescue_key!, PASSWORD)).toMatch(/^SLsk/);
    await waitFor(() =>
      expect(mockToast).toHaveBeenCalledWith(
        expect.objectContaining({
          description: expect.stringContaining(
            `Rescue key rotated. ${KEYRING_BACKUP_NOTICE}`
          ),
          status: "success",
        })
      )
    );
  });

  it("blocks mutations when the on-chain sync fails and retries on demand", async () => {
    const user = userEvent.setup();
    const store = await setupStore();
    syncAccountKeyringMock.mockRejectedValueOnce(new Error("RPC unavailable"));
    render(<KeyringManagerModal account={prepared.account} />, { store });

    expect(await screen.findByTestId("keyring-sync-error")).toHaveTextContent(
      "RPC unavailable"
    );
    expect(screen.getByTestId("rotate-rescue-key")).toBeDisabled();
    expect(screen.getByTestId("add-keyring-scheme-slh-dsa-sha2-128s")).toBeDisabled();

    await act(() => user.click(screen.getByTestId("retry-keyring-sync")));
    await waitFor(() =>
      expect(screen.queryByTestId("keyring-sync-error")).not.toBeInTheDocument()
    );
    expect(screen.getByTestId("rotate-rescue-key")).toBeEnabled();
    expect(screen.getByTestId("add-keyring-scheme-slh-dsa-sha2-128s")).toBeEnabled();
  });
});
