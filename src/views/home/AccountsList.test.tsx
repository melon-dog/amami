import {
  type MnemonicAccount,
  mockAccountLabel,
  mockImplicitAccount,
  mockLedgerAccount,
  mockMnemonicAccount,
  mockSecretKeyAccount,
  mockSocialAccount,
  shortSeedFingerprint,
} from "@amami/core";
import { mockMultisigWithOperations } from "@amami/multisig";
import {
  type AmamiStore,
  WalletClient,
  accountsActions,
  addTestAccount,
  makeStore,
} from "@amami/state";
import { formatPkh, mockImplicitAddress, mockPk } from "@amami/tezos";

import { AccountsList } from "./AccountsList";
import { act, fireEvent, render, screen, userEvent, waitFor, within } from "../../mocks/testUtils";

const GOOGLE_ACCOUNT_LABEL1 = "my google account 1";
const GOOGLE_ACCOUNT_LABEL2 = "my google account 2";
const MOCK_FINGERPRINT1 = "mockFin1";
const MOCK_FINGERPRINT2 = "mockFin2";

let store: AmamiStore;

beforeEach(() => {
  store = makeStore();
  vi.spyOn(WalletClient, "getPeers").mockResolvedValue([]);
});

describe("<AccountsList />", () => {
  describe("deleting account", () => {
    it("shows removal message (for mnemonic & social)", async () => {
      const user = userEvent.setup();
      const mnemonic = mockMnemonicAccount(0);
      const social = mockSocialAccount(1);
      addTestAccount(store, mnemonic);
      addTestAccount(store, social);
      render(<AccountsList />, { store });

      const [socialPopover, mnemonicPopover] = screen.getAllByTestId("popover-cta");
      const [removeSocial, removeMnemonic] = screen.getAllByTestId("popover-remove");

      fireEvent.click(mnemonicPopover);
      await act(() => user.click(removeMnemonic));

      expect(screen.getByTestId("description")).toHaveTextContent(
        "Are you sure you want to remove all accounts derived from Seedphrase mockPrin?"
      );

      fireEvent.click(socialPopover);
      await act(() => user.click(removeSocial));

      expect(screen.getByTestId("description")).toHaveTextContent(
        "Are you sure you want to remove all of your Social accounts?"
      );
    });

    it("removes all accounts linked to a given mnemonic", async () => {
      const user = userEvent.setup();
      restore();
      render(<AccountsList />, { store });

      expect(screen.getAllByTestId(/account-group-seedphrase/i)).toHaveLength(2);
      const seedPhrase1 = screen.getAllByTestId(/account-group-seedphrase/i)[0];

      const { getByTestId, getByRole } = within(seedPhrase1);
      const cta = getByTestId(/^popover-cta$/i);
      fireEvent.click(cta);
      await waitFor(() => expect(getByRole("dialog")).toHaveTextContent("Remove"));

      const removeBtn = getByRole("button", { name: /^remove$/i });

      await act(() => user.click(removeBtn));

      expect(
        screen.getByText(
          `Are you sure you want to remove all accounts derived from Seedphrase ${MOCK_FINGERPRINT1}?`
        )
      ).toBeInTheDocument();

      const confirmBtn = screen.getByRole("button", { name: "Remove All" });

      await act(() => user.click(confirmBtn));

      expect(screen.getAllByTestId(/account-group-seedphrase/i)).toHaveLength(1);
      expect(
        screen.queryByText(
          `Are you sure you want to remove all accounts derived from Seedphrase ${MOCK_FINGERPRINT1}?`
        )
      ).not.toBeInTheDocument();
    });

    it("shows offboarding message for last accounts", async () => {
      const user = userEvent.setup();
      const social1 = mockSocialAccount(0);
      const social2 = mockSocialAccount(1);
      addTestAccount(store, social1);
      addTestAccount(store, social2);

      render(<AccountsList />, { store });

      fireEvent.click(screen.getByTestId("popover-cta"));
      await act(() => user.click(screen.getByTestId("popover-remove")));

      expect(screen.getByTestId("description")).toHaveTextContent(
        "Removing all your accounts will off-board you from Amami. " +
        "This will remove or reset all customized settings to their defaults. " +
        "Personal data (including saved contacts, master password and accounts) won't be affected."
      );
    });
  });

  it("opens the account group menu aligned to the end so it opens to the left", () => {
    addTestAccount(store, mockMnemonicAccount(0));
    render(<AccountsList />, { store });

    fireEvent.click(screen.getByTestId("popover-cta"));

    expect(screen.getByRole("dialog").parentElement).toHaveClass("inset-e-0");
  });

  it("doesn't display hidden accounts", () => {
    const mnemonic = mockMnemonicAccount(0);
    const social = mockSocialAccount(1);
    addTestAccount(store, mnemonic);
    addTestAccount(store, social);
    store.dispatch(accountsActions.setAccountHidden({ pkh: social.address.pkh, hidden: true }));

    render(<AccountsList />, { store });

    expect(screen.getAllByTestId("account-tile-container")).toHaveLength(1);
    expect(screen.getByText(mnemonic.label)).toBeInTheDocument();
    expect(screen.queryByText(social.label)).not.toBeInTheDocument();
  });

  it("hides account groups with no visible accounts", () => {
    const mnemonic1 = mockMnemonicAccount(0);
    const mnemonic2 = mockMnemonicAccount(1);
    addTestAccount(store, mnemonic1);
    addTestAccount(store, mnemonic2);
    store.dispatch(
      accountsActions.setAccountHidden({ pkh: mnemonic1.address.pkh, hidden: true })
    );
    store.dispatch(
      accountsActions.setAccountHidden({ pkh: mnemonic2.address.pkh, hidden: true })
    );

    render(<AccountsList />, { store });

    expect(screen.queryAllByTestId(/account-group-seedphrase/i)).toHaveLength(0);
    expect(screen.queryAllByTestId("account-tile-container")).toHaveLength(0);
  });

  it("displays accounts in store with label and formated pkh", () => {
    addTestAccount(store, mockMnemonicAccount(0));
    addTestAccount(store, mockMnemonicAccount(1));
    addTestAccount(store, mockMnemonicAccount(2));

    render(<AccountsList />, { store });

    const results = screen.getAllByTestId("account-tile-container");
    expect(results).toHaveLength(3);

    results.forEach((result, i) => {
      const { getByTestId } = within(result);
      const identifiers = getByTestId("account-identifier");

      expect(identifiers).toHaveTextContent(mockAccountLabel(i));
      expect(identifiers).toHaveTextContent(formatPkh(mockImplicitAddress(i).pkh));
    });
  });

  it("displays accounts by group (case mnemonic social and multisig)", () => {
    restore();
    render(<AccountsList />, { store });
    expect(screen.getAllByTestId("account-tile-container")).toHaveLength(7);
    expect(screen.getAllByTestId(/group-title/)).toHaveLength(4);

    const socialAccounts = screen.getByTestId(/account-group-social/i);
    expect(within(socialAccounts).getAllByTestId("account-tile-container")).toHaveLength(2);
    expect(socialAccounts).toHaveTextContent("Social accounts");
    expect(socialAccounts).toHaveTextContent(GOOGLE_ACCOUNT_LABEL2);
    expect(socialAccounts).toHaveTextContent(GOOGLE_ACCOUNT_LABEL2);

    const seedPhrase1 = screen.getByTestId(`account-group-Seedphrase ${MOCK_FINGERPRINT1}`);
    expect(within(seedPhrase1).getAllByTestId("account-tile-container")).toHaveLength(2);
    expect(seedPhrase1).toHaveTextContent(`Seedphrase ${MOCK_FINGERPRINT1}`);
    expect(seedPhrase1).toHaveTextContent("Mnemonic 1.1");
    expect(seedPhrase1).toHaveTextContent("Mnemonic 1.2");

    const seedPhrase2 = screen.getByTestId(`account-group-Seedphrase ${MOCK_FINGERPRINT2}`);
    expect(within(seedPhrase2).getAllByTestId("account-tile-container")).toHaveLength(1);
    expect(seedPhrase2).toHaveTextContent(`Seedphrase ${MOCK_FINGERPRINT2}`);
    expect(seedPhrase2).toHaveTextContent("Mnemonic 2");

    const multisigAccounts = screen.getByTestId(/account-group-multisig/i);
    expect(within(multisigAccounts).getAllByTestId("account-tile-container")).toHaveLength(2);
    expect(multisigAccounts).toHaveTextContent(/multisig account 0/i);
    expect(multisigAccounts).toHaveTextContent(/multisig account 1/i);
  });

  it("includes the social provider in mnemonic group labels", () => {
    const google = mockMnemonicAccount(2, { socialProvider: "google", socialId: "google-id" });
    const twitter = mockMnemonicAccount(3, { socialProvider: "twitter", socialId: "twitter-id" });
    addTestAccount(store, google);
    addTestAccount(store, twitter);
    render(<AccountsList />, { store });

    const googleGroup = screen.getByTestId(
      `account-group-Google Seedphrase ${google.seedFingerPrint}`
    );
    expect(within(googleGroup).getByTestId("google-icon")).toBeInTheDocument();
    expect(within(googleGroup).getByTestId("group-title")).toHaveTextContent(
      `Seedphrase ${shortSeedFingerprint(google.seedFingerPrint)}`
    );
    expect(within(googleGroup).getByTestId("group-title")).toHaveAttribute(
      "aria-label",
      `Google Seedphrase ${shortSeedFingerprint(google.seedFingerPrint)}`
    );

    const twitterGroup = screen.getByTestId(
      `account-group-X Seedphrase ${twitter.seedFingerPrint}`
    );
    expect(within(twitterGroup).getByTestId("twitter-icon")).toBeInTheDocument();
    expect(within(twitterGroup).getByTestId("group-title")).toHaveTextContent(
      `Seedphrase ${shortSeedFingerprint(twitter.seedFingerPrint)}`
    );
    expect(within(twitterGroup).getByTestId("group-title")).toHaveAttribute(
      "aria-label",
      `X Seedphrase ${shortSeedFingerprint(twitter.seedFingerPrint)}`
    );
  });

  it("orders social, normal, ledger and multisig groups", () => {
    addTestAccount(
      store,
      mockMnemonicAccount(1, { seedFingerPrint: "normal-fp" })
    );
    addTestAccount(
      store,
      mockMnemonicAccount(0, {
        seedFingerPrint: "social-fp",
        socialProvider: "google",
        socialId: "google-id",
      })
    );
    addTestAccount(store, mockLedgerAccount(3));
    addTestAccount(store, mockSecretKeyAccount(2));
    addTestAccount(store, mockMultisigWithOperations(2));
    render(<AccountsList />, { store });

    const labels = screen
      .getAllByTestId("group-title")
      .map(element => element.getAttribute("aria-label"));

    expect(labels).toEqual([
      "Google Seedphrase social-f",
      "Seedphrase normal-f",
      "Secret key accounts",
      "Ledger accounts",
      "Multisig accounts",
    ]);
  });

  it("shows ledger accounts just before multisig accounts", () => {
    addTestAccount(store, mockMnemonicAccount(0));
    addTestAccount(store, mockLedgerAccount(1));
    addTestAccount(store, mockSecretKeyAccount(2));
    addTestAccount(store, mockMultisigWithOperations(3));
    render(<AccountsList />, { store });

    const titles = screen.getAllByTestId("group-title").map(element => element.textContent);

    expect(titles.slice(-2)).toEqual(["Ledger accounts", "Multisig accounts"]);
  });
});

const restore = () => {
  store.dispatch(
    accountsActions.addMnemonicAccounts({
      seedFingerprint: MOCK_FINGERPRINT1,
      accounts: [
        mockImplicitAccount(0, "mnemonic", MOCK_FINGERPRINT1, "Mnemonic 1.1"),
        mockImplicitAccount(1, "mnemonic", MOCK_FINGERPRINT1, "Mnemonic 1.2"),
      ] as MnemonicAccount[],
      encryptedMnemonic: { mock: "encrypted 1" } as any,
    })
  );
  store.dispatch(
    accountsActions.addMnemonicAccounts({
      seedFingerprint: MOCK_FINGERPRINT2,
      accounts: [
        mockImplicitAccount(4, "mnemonic", MOCK_FINGERPRINT2, "Mnemonic 2"),
      ] as MnemonicAccount[],
      encryptedMnemonic: { mock: "encrypted 2" } as any,
    })
  );

  addTestAccount(store, {
    type: "social",
    idp: "google",
    address: mockImplicitAddress(6),
    pk: mockPk(6),
    label: GOOGLE_ACCOUNT_LABEL1,
  });

  addTestAccount(store, {
    type: "social",
    idp: "google",
    address: mockImplicitAddress(7),
    pk: mockPk(7),
    label: GOOGLE_ACCOUNT_LABEL2,
  });

  addTestAccount(store, mockMultisigWithOperations(0));
  addTestAccount(store, mockMultisigWithOperations(1));
};
