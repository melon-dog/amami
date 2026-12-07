import {
  mockLedgerAccount,
  mockMnemonicAccount,
  mockMultisigAccount,
  mockSocialAccount,
} from "@amami/core";
import { type IDP } from "@amami/social-auth";
import { type AmamiStore, addTestAccount, makeStore } from "@amami/state";

import { AccountTileIcon } from "./AccountTileIcon";
import { render, screen } from "../../mocks/testUtils";

let store: AmamiStore;

beforeEach(() => {
  store = makeStore();
});

describe("<AccountTileIcon />", () => {
  it.each(["mnemonic", "secret_key"])("displays the %s icon", () => {
    render(<AccountTileIcon account={mockMnemonicAccount(0)} size="sm" />, { store });
    expect(screen.getByTestId("identicon")).toBeVisible();
  });

  it.each([
    ["lg", "48px"],
    ["sm", "30px"],
  ] as const)("fills the %s identicon container", (size, expectedSize) => {
    render(<AccountTileIcon account={mockMnemonicAccount(0)} size={size} />, { store });

    const icon = screen.getByTestId("identicon");
    expect(icon).toHaveStyle({ width: expectedSize, height: expectedSize });
    expect(icon).toHaveClass("object-cover");
  });

  it.each([
    "google" as const,
    "facebook" as const,
    "twitter" as const,
    "reddit" as const,
    "email" as const,
  ])("displays the %s social icon", (idp: IDP) => {
    render(<AccountTileIcon account={mockSocialAccount(0, "account label", idp)} size="sm" />, {
      store,
    });
    expect(screen.getByTestId(`${idp}-icon`)).toBeVisible();
  });

  it("displays the ledger icon", () => {
    const account = mockLedgerAccount(0);
    addTestAccount(store, account);

    render(<AccountTileIcon account={account} size="sm" />, { store });

    expect(screen.getByTestId("ledger-icon")).toBeVisible();
  });

  it("displays the multisig icon", () => {
    const account = mockMultisigAccount(0);
    addTestAccount(store, account);

    render(<AccountTileIcon account={account} size="sm" />, { store });

    expect(screen.getByTestId("key-icon")).toBeVisible();
  });

  it.each([
    ["ledger", mockLedgerAccount(0), "ledger-icon"],
    ["multisig", mockMultisigAccount(0), "key-icon"],
  ] as const)("renders the %s icon in a square tile", (_, account, testId) => {
    addTestAccount(store, account);

    render(<AccountTileIcon account={account} size="sm" />, { store });

    expect(screen.getByTestId(testId).parentElement).toHaveClass(
      "size-7.5",
      "shrink-0",
      "bg-gray-500"
    );
  });
});
