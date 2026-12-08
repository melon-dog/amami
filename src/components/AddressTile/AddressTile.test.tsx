import { ACCOUNT_NAME_MAX_LENGTH } from "@amami/components";
import { mockMnemonicAccount, mockMultisigAccount, rawAccountFixture } from "@amami/core";
import { type AmamiStore, addTestAccount, assetsActions, makeStore } from "@amami/state";
import { formatPkh } from "@amami/tezos";

import { AddressTile } from "./AddressTile";
import { render, screen } from "../../mocks/testUtils";

let store: AmamiStore;

beforeEach(() => {
  store = makeStore();
});

describe("<AddressTileIcon />", () => {
  it("displays label", () => {
    const account = mockMnemonicAccount(0);
    addTestAccount(store, account);

    render(<AddressTile address={account.address} />, { store });

    expect(screen.getByText("Account")).toBeVisible();
  });

  it("truncates the label to the provided length", () => {
    const account = mockMnemonicAccount(0, { label: "LongAccountName" });
    addTestAccount(store, account);

    render(<AddressTile address={account.address} labelMaxLength={ACCOUNT_NAME_MAX_LENGTH} />, {
      store,
    });

    expect(screen.getByText("LongA...tName")).toHaveAttribute("title", "LongAccountName");
  });

  describe("address", () => {
    it("is formatted when known", () => {
      const account = mockMnemonicAccount(0);
      addTestAccount(store, account);

      render(<AddressTile address={account.address} />, { store });

      expect(screen.getByText(formatPkh(account.address.pkh))).toBeVisible();
    });

    it("is not formatted when unknown", () => {
      const account = mockMnemonicAccount(0);

      render(<AddressTile address={account.address} />, { store });

      expect(screen.getByText(account.address.pkh)).toBeVisible();
    });
  });

  describe("balance", () => {
    it("is hidden when empty", () => {
      const account = mockMnemonicAccount(0);

      render(<AddressTile address={account.address} />, { store });

      expect(screen.queryByTestId("pretty-number")).not.toBeInTheDocument();
    });

    it("is shown when it holds tez", () => {
      const account = mockMnemonicAccount(0);
      addTestAccount(store, account);
      store.dispatch(
        assetsActions.updateAccountStates([
          rawAccountFixture({
            address: mockMnemonicAccount(0).address.pkh,
            balance: 5000000,
          }),
        ])
      );

      render(<AddressTile address={account.address} />, { store });

      expect(screen.getByTestId("pretty-number")).toBeVisible();
      expect(screen.getByText("5")).toBeVisible();
      expect(screen.getByText(".000000 ꜩ")).toBeVisible();
      expect(screen.getByTestId("address-tile")).toHaveClass("gap-2.5");
      expect(screen.getByTestId("account-balance")).toHaveClass("shrink-0");
      expect(screen.getByTestId("pretty-number")).toHaveClass("max-inline-21.25");
    });

    it("keeps the address separated from a long balance", () => {
      const account = mockMultisigAccount(0);
      addTestAccount(store, account);
      store.dispatch(
        assetsActions.updateAccountStates([
          rawAccountFixture({
            address: account.address.pkh,
            balance: 1103800800,
          }),
        ])
      );

      render(<AddressTile address={account.address} />, { store });

      expect(screen.getByTestId("address-tile")).toHaveClass("gap-2.5");
      expect(screen.getByText("Multisig Account 0")).toHaveClass("truncate");
      expect(screen.getByText(formatPkh(account.address.pkh))).toHaveClass(
        "shrink-0",
        "whitespace-nowrap"
      );
      expect(screen.getByTestId("account-balance")).toHaveClass("shrink-0");
      expect(screen.getByText("1,103")).toBeVisible();
      expect(screen.getByText(".800800 ꜩ")).toBeVisible();
    });

    it("shows a custom right element instead of the balance", () => {
      const account = mockMnemonicAccount(0);
      addTestAccount(store, account);
      store.dispatch(
        assetsActions.updateAccountStates([
          rawAccountFixture({ address: account.address.pkh, balance: 5000000 }),
        ])
      );

      render(
        <AddressTile
          address={account.address}
          rightElement={<button type="button">Unhide</button>}
        />,
        { store }
      );

      expect(screen.getByRole("button", { name: "Unhide" })).toBeVisible();
      expect(screen.queryByTestId("pretty-number")).not.toBeInTheDocument();
    });

    it('is hidden when "hideBalance" is true', () => {
      const account = mockMnemonicAccount(0);
      addTestAccount(store, account);
      store.dispatch(
        assetsActions.updateAccountStates([
          rawAccountFixture({ address: mockMnemonicAccount(0).address.pkh, balance: 5000000 }),
        ])
      );

      render(<AddressTile address={account.address} hideBalance />, { store });

      expect(screen.queryByTestId("pretty-number")).not.toBeInTheDocument();
    });
  });
});
