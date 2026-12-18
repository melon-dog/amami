import {
  type AmamiStore,
  addTestAccount,
  makeStore,
  mockToast,
} from "@amami/state";
import { type SecretKeyAccount } from "@amami/core";
import { decrypt } from "@amami/crypto";
import {
  type AmamiRescueKeyV1,
  createRescueKeyExport,
  importRescueKeyExport,
} from "@amami/pq-crypto";

const syncAccountKeyringMock = vi.hoisted(() => vi.fn());
vi.mock("@amami/state", async () => ({
  ...(await vi.importActual("@amami/state")),
  useSyncAccountKeyring: () => syncAccountKeyringMock,
}));

import { RescueKeyImportModal } from "./RescueKeyImportModal";
import {
  act,
  dynamicModalContextMock,
  fireEvent,
  render,
  screen,
  userEvent,
  waitFor,
} from "../../mocks/testUtils";

const EXPORT_PASSWORD = "export-password";
const WALLET_PASSWORD = "wallet-password";
const SEED = new Uint8Array(32).fill(0x55);

let store: AmamiStore;
let exported: AmamiRescueKeyV1;
let nonRescueExport: AmamiRescueKeyV1;
let account: SecretKeyAccount;

beforeAll(async () => {
  exported = await createRescueKeyExport({
    seed: SEED,
    password: EXPORT_PASSWORD,
    label: "Rescue",
  });
  nonRescueExport = await createRescueKeyExport({
    seed: new Uint8Array(32).fill(0x66),
    password: EXPORT_PASSWORD,
    label: "Extra key",
  });
});

beforeEach(() => {
  store = makeStore();
  account = {
    type: "secret_key",
    curve: "ed25519",
    label: "Rescue account",
    pk: "edpk1",
    address: { type: "implicit", pkh: "tz1RescueAccountPkh" },
    keyring: {
      keys: [
        { name: "default", scheme: "ed25519", publicKey: "edpk1" },
        {
          name: "rescue_key",
          scheme: "slh-dsa-sha2-128s",
          publicKey: exported.publicKey,
        },
      ],
    },
  };
  addTestAccount(store, account);
  dynamicModalContextMock.onClose.mockClear();
  syncAccountKeyringMock.mockReset();
  syncAccountKeyringMock.mockImplementation(async (target: any, network: any) => {
    const keyring =
      store.getState().accounts.keyrings[network.name]?.[target.address.pkh]
        ?.keyring;
    if (!keyring) {
      return { status: "legacy", account: target };
    }
    return {
      status: "synced",
      keyring,
      account: { ...target, keyring },
    };
  });
});

describe("<RescueKeyImportModal />", () => {
  it("decrypts an offline backup and restores its rescue secret to the matching account", async () => {
    const user = userEvent.setup();
    render(<RescueKeyImportModal />, { store });

    fireEvent.change(screen.getByTestId("rescue-import-json"), {
      target: { value: JSON.stringify(exported) },
    });
    await act(() =>
      user.type(
        screen.getByTestId("rescue-import-password"),
        EXPORT_PASSWORD
      )
    );
    await act(() => user.tab());
    await waitFor(() =>
      expect(screen.getByTestId("validate-rescue-import")).toBeEnabled()
    );
    await act(() => user.click(screen.getByTestId("validate-rescue-import")));

    const result = await screen.findByTestId("rescue-import-result");
    expect(result).toHaveTextContent("Valid rescue key");
    expect(result).toHaveTextContent(exported.publicKey);

    await act(() =>
      user.type(
        screen.getByTestId("rescue-wallet-password"),
        WALLET_PASSWORD
      )
    );
    await act(() => user.tab());
    await act(() =>
      user.click(
        screen.getByTestId(`restore-rescue-key-${account.address.pkh}`)
      )
    );

    await waitFor(async () => {
      const restored =
        store.getState().accounts.keyringSecretKeys.mainnet?.[
          account.address.pkh
        ]?.rescue_key;
      expect(restored).toBeDefined();
      const imported = await importRescueKeyExport(
        JSON.stringify(exported),
        EXPORT_PASSWORD
      );
      expect(await decrypt(restored!, WALLET_PASSWORD)).toContain("SLsk");
      expect(imported.publicKey).toBe(exported.publicKey);
    });
  });

  it("restores an exported non-rescue keyring key", async () => {
    const user = userEvent.setup();
    addTestAccount(store, {
      ...account,
      address: { type: "implicit", pkh: "tz1ExtraKeyPkh" },
      keyring: {
        keys: [
          { name: "default", scheme: "ed25519", publicKey: "edpk1" },
          {
            name: "backup",
            scheme: "slh-dsa-sha2-128s",
            publicKey: nonRescueExport.publicKey,
          },
        ],
      },
    });
    render(<RescueKeyImportModal />, { store });

    fireEvent.change(screen.getByTestId("rescue-import-json"), {
      target: { value: JSON.stringify(nonRescueExport) },
    });
    await act(() =>
      user.type(
        screen.getByTestId("rescue-import-password"),
        EXPORT_PASSWORD
      )
    );
    await act(() => user.tab());
    await waitFor(() =>
      expect(screen.getByTestId("validate-rescue-import")).toBeEnabled()
    );
    await act(() => user.click(screen.getByTestId("validate-rescue-import")));

    const result = await screen.findByTestId("rescue-import-result");
    expect(result).toHaveTextContent("Valid rescue key");
    expect(result).toHaveTextContent(nonRescueExport.publicKey);

    await act(() =>
      user.type(
        screen.getByTestId("rescue-wallet-password"),
        WALLET_PASSWORD
      )
    );
    await act(() => user.tab());
    await act(() =>
      user.click(
        screen.getByTestId("restore-keyring-key-tz1ExtraKeyPkh-backup")
      )
    );

    await waitFor(async () => {
      const restored =
        store.getState().accounts.keyringSecretKeys.mainnet?.[
          "tz1ExtraKeyPkh"
        ]?.backup;
      expect(restored).toBeDefined();
      expect(await decrypt(restored!, WALLET_PASSWORD)).toContain("SLsk");
    });
  });

  it("blocks restoring when the on-chain keyring cannot be verified", async () => {
    const user = userEvent.setup();
    render(<RescueKeyImportModal />, { store });

    fireEvent.change(screen.getByTestId("rescue-import-json"), {
      target: { value: JSON.stringify(exported) },
    });
    await act(() =>
      user.type(
        screen.getByTestId("rescue-import-password"),
        EXPORT_PASSWORD
      )
    );
    await act(() => user.tab());
    await waitFor(() =>
      expect(screen.getByTestId("validate-rescue-import")).toBeEnabled()
    );
    await act(() => user.click(screen.getByTestId("validate-rescue-import")));

    await screen.findByTestId("rescue-import-result");
    expect(syncAccountKeyringMock).toHaveBeenCalledTimes(1);

    syncAccountKeyringMock.mockRejectedValueOnce(new Error("RPC unavailable"));
    await act(() =>
      user.type(
        screen.getByTestId("rescue-wallet-password"),
        WALLET_PASSWORD
      )
    );
    await act(() => user.tab());
    await act(() =>
      user.click(
        screen.getByTestId(`restore-rescue-key-${account.address.pkh}`)
      )
    );

    await waitFor(() =>
      expect(mockToast).toHaveBeenCalledWith(
        expect.objectContaining({
          status: "error",
        })
      )
    );
    expect(
      store.getState().accounts.keyringSecretKeys.mainnet?.[
        account.address.pkh
      ]?.rescue_key
    ).toBeUndefined();
    expect(dynamicModalContextMock.onClose).not.toHaveBeenCalled();
  });
});
