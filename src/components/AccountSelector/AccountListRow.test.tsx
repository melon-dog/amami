import { mockMnemonicAccount, rawAccountFixture } from "@amami/core";
import { addTestAccount, assetsActions, makeStore } from "@amami/state";

import { AccountListRow } from "./AccountListRow";
import { render, screen } from "../../mocks/testUtils";

describe("<AccountListRow />", () => {
  it("truncates the balance to 2 decimals", () => {
    const store = makeStore();
    const account = mockMnemonicAccount(0, { label: "LongAccountName" });
    addTestAccount(store, account);
    store.dispatch(
      assetsActions.updateAccountStates([
        rawAccountFixture({ address: account.address.pkh, balance: 1999999 }),
      ])
    );

    render(<AccountListRow address={account.address} />, { store });

    expect(screen.getByText("LongA...tName")).toHaveAttribute("title", "LongAccountName");
    expect(screen.getByTestId("account-balance")).toHaveTextContent("1.99 ꜩ");
  });
});
