import {
  type AmamiStore,
  addTestAccount,
  makeStore,
} from "@amami/state";
import { type SecretKeyAccount } from "@amami/core";
import { decrypt } from "@amami/crypto";
import {
  type AmamiRescueKeyV1,
  createRescueKeyExport,
  importRescueKeyExport,
} from "@amami/pq-crypto";

import { RescueKeyImportModal } from "./RescueKeyImportModal";
import {
  act,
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
let account: SecretKeyAccount;

beforeAll(async () => {
  exported = await createRescueKeyExport({
    seed: SEED,
    password: EXPORT_PASSWORD,
    label: "Rescue",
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
});
