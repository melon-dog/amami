import {
  type AmamiStore,
  accountsActions,
  generateTzaAccountMaterial,
  makeStore,
  mockToast,
  prepareTzaAccount,
} from "@amami/state";

const syncAccountKeyringMock = vi.hoisted(() => vi.fn());
vi.mock("@amami/state", async () => ({
  ...(await vi.importActual("@amami/state")),
  useSyncAccountKeyring: () => syncAccountKeyringMock,
}));

import { CreateTzaAccount } from "./CreateTzaAccount";
import { KEYRING_BACKUP_NOTICE } from "./keyringBackupNotice";
import {
  act,
  render,
  screen,
  userEvent,
  waitFor,
} from "../../mocks/testUtils";

vi.mock("@amami/tezos", async () => ({
  ...(await vi.importActual("@amami/tezos")),
  submitInitAccountOperation: vi.fn().mockResolvedValue({ opHash: "ooTza" }),
  waitForViennaOperation: vi.fn().mockResolvedValue(undefined),
}));

import { submitInitAccountOperation, waitForViennaOperation } from "@amami/tezos";

const PASSWORD = "password123";

let store: AmamiStore;

beforeEach(() => {
  mockToast.mockClear();
  store = makeStore();
  syncAccountKeyringMock.mockReset();
  syncAccountKeyringMock.mockImplementation(async (account: any) => ({
    status: "legacy",
    account,
  }));
  vi.mocked(submitInitAccountOperation).mockClear();
  vi.mocked(submitInitAccountOperation).mockResolvedValue({ opHash: "ooTza" } as any);
  vi.mocked(waitForViennaOperation).mockClear();
  vi.mocked(waitForViennaOperation).mockResolvedValue(undefined);
});

describe("<CreateTzaAccount />", () => {
  it("persists an encrypted draft before funding, then initializes and saves the account", async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(<CreateTzaAccount onClose={onClose} />, { store });

    await act(() => user.type(screen.getByTestId("password"), PASSWORD));
    await act(() => user.tab());
    await waitFor(() =>
      expect(screen.getByTestId("generate-tza-material")).toBeEnabled()
    );
    await act(() => user.click(screen.getByTestId("generate-tza-material")));

    const addressElement = await screen.findByTestId("tza-address");
    expect(addressElement).toHaveTextContent(/^tza/);
    expect(screen.queryByTestId("tza-origin-address")).not.toBeInTheDocument();
    expect(screen.getByTestId("tza-key-default")).toHaveTextContent("ml-dsa-44");
    expect(screen.getByTestId("tza-key-rescue_key")).toHaveTextContent(
      "slh-dsa-sha2-128s"
    );
    expect(screen.queryByTestId("tza-key-pq")).not.toBeInTheDocument();
    expect(screen.getByTestId("tza-backup-reminder")).toHaveTextContent(
      "Download a new Amami backup to include this draft and its rescue key."
    );
    expect(mockToast).toHaveBeenCalledWith(
      expect.objectContaining({
        description: expect.stringContaining(
          `Encrypted tza draft saved for this network. Fund the address before initializing. ${KEYRING_BACKUP_NOTICE}`
        ),
        status: "success",
      })
    );

    const draft = store.getState().accounts.tzaDrafts.mainnet;
    expect(draft).toBeDefined();
    expect(draft?.account.address.pkh).toMatch(/^tza/);
    expect(store.getState().accounts.items).toHaveLength(0);
    expect(submitInitAccountOperation).not.toHaveBeenCalled();

    await waitFor(() =>
      expect(screen.getByTestId("initialize-tza-account")).toBeEnabled()
    );
    await act(() => user.click(screen.getByTestId("initialize-tza-account")));

    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
    expect(mockToast).toHaveBeenCalledWith(
      expect.objectContaining({
        description: expect.stringContaining(
          `tza account created! ${KEYRING_BACKUP_NOTICE}`
        ),
        status: "success",
      })
    );
    expect(submitInitAccountOperation).toHaveBeenCalledWith(
      expect.objectContaining({
        keys: expect.arrayContaining([
          expect.objectContaining({ name: "default", scheme: "ml-dsa-44" }),
          expect.objectContaining({
            name: "rescue_key",
            scheme: "slh-dsa-sha2-128s",
          }),
        ]),
      })
    );
    expect(waitForViennaOperation).toHaveBeenCalledWith(
      expect.anything(),
      "ooTza"
    );
    const state = store.getState().accounts;
    expect(state.tzaDrafts.mainnet).toBeUndefined();
    expect(state.items).toHaveLength(1);
    const account = state.items[0];
    expect(account.address.pkh.startsWith("tza")).toBe(true);
    expect(account.keyring).toBeUndefined();
    expect(
      state.keyrings.mainnet?.[account.address.pkh]?.keyring.keys.map(
        key => key.name
      )
    ).toEqual(["default", "rescue_key"]);
    expect(state.secretKeys[account.address.pkh]).toBeDefined();
    expect(
      state.keyringSecretKeys.mainnet?.[account.address.pkh]?.rescue_key
    ).toBeDefined();
  });

  it("recovers a draft whose Init_account was already included before saving", async () => {
    const user = userEvent.setup();
    const material = await generateTzaAccountMaterial();
    const draft = await prepareTzaAccount({
      material,
      label: "tza Account",
      password: PASSWORD,
    });
    store.dispatch(
      accountsActions.saveTzaDraft({ networkName: "mainnet", draft })
    );
    syncAccountKeyringMock.mockResolvedValueOnce({
      status: "synced",
      account: draft.account,
      keyring: draft.account.keyring,
    });
    const onClose = vi.fn();
    render(<CreateTzaAccount onClose={onClose} />, { store });

    await act(() => user.type(screen.getByTestId("password"), PASSWORD));
    await act(() => user.tab());
    await waitFor(() =>
      expect(screen.getByTestId("initialize-tza-account")).toBeEnabled()
    );
    await act(() => user.click(screen.getByTestId("initialize-tza-account")));

    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
    expect(mockToast).toHaveBeenCalledWith(
      expect.objectContaining({
        description: expect.stringContaining(
          `Recovered the already initialized tza account. ${KEYRING_BACKUP_NOTICE}`
        ),
        status: "success",
      })
    );
    expect(submitInitAccountOperation).not.toHaveBeenCalled();
    expect(store.getState().accounts.tzaDrafts.mainnet).toBeUndefined();
    const stored = store.getState().accounts.items.find(
      item => item.address.pkh === draft.account.address.pkh
    );
    expect(stored).toBeDefined();
    expect(
      store.getState().accounts.keyringSecretKeys.mainnet?.[
        draft.account.address.pkh
      ]?.rescue_key
    ).toBeDefined();
    expect(syncAccountKeyringMock).toHaveBeenCalledTimes(2);
  });

  it("resumes a saved draft and can discard it", async () => {
    const user = userEvent.setup();
    const material = await generateTzaAccountMaterial();
    const draft = await prepareTzaAccount({
      material,
      label: "tza Account",
      password: PASSWORD,
    });
    store.dispatch(
      accountsActions.saveTzaDraft({ networkName: "mainnet", draft })
    );
    render(<CreateTzaAccount onClose={vi.fn()} />, { store });

    expect(await screen.findByTestId("tza-address")).toHaveTextContent(
      material.address
    );
    await act(() => user.click(screen.getByTestId("discard-tza-draft")));
    await waitFor(() =>
      expect(store.getState().accounts.tzaDrafts.mainnet).toBeUndefined()
    );
    expect(screen.getByTestId("generate-tza-material")).toBeInTheDocument();
  });
});
