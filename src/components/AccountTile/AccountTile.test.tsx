import {
  mockLedgerAccount,
  mockMnemonicAccount,
  mockMultisigAccount,
  rawAccountFixture,
} from "@amami/core";
import { type AmamiStore, addTestAccount, assetsActions, makeStore } from "@amami/state";

import { AccountTile, accountIconGradient, contactIconGradient } from "./AccountTile";
import { act, render, screen, userEvent } from "../../mocks/testUtils";

let store: AmamiStore;

beforeEach(() => {
  store = makeStore();
});

describe("<AccountTile />", () => {
  describe.each([
    {
      iconTestId: "identicon",
      account: mockMnemonicAccount(0),
    },
    {
      iconTestId: "ledger-icon",
      account: mockLedgerAccount(0),
    },
    {
      iconTestId: "key-icon",
      account: mockMultisigAccount(0),
    },
  ])("$account.type account", ({ iconTestId, account }) => {
    beforeEach(() => addTestAccount(store, account));

    it("renders icon", () => {
      render(<AccountTile account={account} />, { store });

      expect(screen.getByTestId(iconTestId)).toBeInTheDocument();
    });

    it("renders label", () => {
      render(<AccountTile account={account} />, { store });

      expect(screen.getByText(account.label)).toBeInTheDocument();
    });

    describe("account selection", () => {
      const testId = `account-tile-${account.address.pkh}`;

      it("is not selected if nothing has been selected", () => {
        render(<AccountTile account={account} />, { store });

        expect(screen.getByTestId(testId, { exact: true })).toBeInTheDocument();
        expect(screen.queryByTestId(`${testId}-selected`)).not.toBeInTheDocument();
      });

      it("is not selected if another account is selected", () => {
        render(<AccountTile account={account} isSelected={false} />, { store });

        expect(screen.getByTestId(testId, { exact: true })).toBeInTheDocument();
        expect(screen.queryByTestId(`${testId}-selected`)).not.toBeInTheDocument();
      });

      it("is highlighted when selected", () => {
        render(<AccountTile account={account} isSelected />, { store });

        expect(screen.queryByTestId(testId, { exact: true })).not.toBeInTheDocument();
        expect(screen.getByTestId(`${testId}-selected`)).toBeInTheDocument();
      });

      it("calls the onSelect callback on a click", async () => {
        const user = userEvent.setup();
        const spy = vi.fn();

        render(<AccountTile account={account} onSelect={spy} />, { store });

        await act(() => user.click(screen.getByTestId("account-tile-container")));

        expect(spy).toHaveBeenCalledWith(account);
      });
    });
  });

  describe("staked balance", () => {
    const account = mockMnemonicAccount(0);

    beforeEach(() => addTestAccount(store, account));

    it("shows Delegated when there is no staked tez and the account is delegated", () => {
      store.dispatch(
        assetsActions.updateAccountStates([
          rawAccountFixture({ address: account.address.pkh, stakedBalance: 0 }),
        ])
      );

      render(<AccountTile account={account} />, { store });

      expect(screen.queryByTestId("staked-balance")).not.toBeInTheDocument();
      expect(screen.getByTestId("is-delegated")).toHaveTextContent("Delegated");
    });

    it("replaces Delegated when the account has staked tez", () => {
      store.dispatch(
        assetsActions.updateAccountStates([
          rawAccountFixture({
            address: account.address.pkh,
            balance: 2234000,
            stakedBalance: 1234000,
          }),
        ])
      );

      render(<AccountTile account={account} />, { store });

      expect(screen.getByTestId("balance")).toHaveTextContent("1 ꜩ");
      expect(screen.getByTestId("balance")).toHaveClass("font-mono");
      expect(screen.getByTestId("staked-balance")).toHaveTextContent("Staked: 1.234 ꜩ");
      expect(screen.getByTestId("staked-balance").querySelector(".font-mono")).toHaveTextContent(
        "1.234 ꜩ"
      );
      expect(screen.queryByTestId("is-delegated")).not.toBeInTheDocument();
    });

    it("does not show Delegated when the account is not delegated", () => {
      store.dispatch(
        assetsActions.updateAccountStates([
          rawAccountFixture({
            address: account.address.pkh,
            delegate: null,
            stakedBalance: 0,
          }),
        ])
      );

      render(<AccountTile account={account} />, { store });

      expect(screen.queryByTestId("staked-balance")).not.toBeInTheDocument();
      expect(screen.getByTestId("is-delegated")).not.toHaveTextContent("Delegated");
    });
  });
});

describe("accountIconGradient", () => {
  it("builds a valid alpha color for CSS variable based accounts", () => {
    const gradient = accountIconGradient({ account: mockLedgerAccount(0), radius: "120px" });

    expect(gradient).toContain("color-mix(in srgb, var(--color-gray-450) 37.65%, transparent)");
    expect(gradient).not.toContain("var(--color-gray-450)60");
    expect(gradient).toContain("var(--color-gray-900)");
  });

  it("keeps the hex alpha format for identicon colors", () => {
    const gradient = accountIconGradient({ account: mockMnemonicAccount(0), radius: "100px" });

    expect(gradient).toMatch(/#[0-9a-f]{6}60/);
  });
});

describe("contactIconGradient", () => {
  it("uses the address identicon color", () => {
    const pkh = mockMnemonicAccount(0).address.pkh;
    const gradient = contactIconGradient({ pkh, radius: "100px" });

    expect(gradient).toMatch(/#[0-9a-f]{6}60/);
    expect(gradient).toContain("var(--color-gray-900)");
  });
});
