import { mockMnemonicAccount } from "@amami/core";
import { type AmamiStore, accountsActions, addTestAccount, makeStore } from "@amami/state";

import { HiddenAccountsDrawerCard } from "./HiddenAccountsDrawerCard";
import { act, render, screen, userEvent, within } from "../../mocks/testUtils";

let store: AmamiStore;

beforeEach(() => {
  store = makeStore();
});

describe("<HiddenAccountsDrawerCard />", () => {
  it("opens the drawer with the hidden accounts", async () => {
    const user = userEvent.setup();
    const visible = mockMnemonicAccount(0);
    const hidden = mockMnemonicAccount(1);
    addTestAccount(store, visible);
    addTestAccount(store, hidden);
    store.dispatch(accountsActions.setAccountHidden({ pkh: hidden.address.pkh, hidden: true }));

    render(<HiddenAccountsDrawerCard />, { store });

    await act(() => user.click(screen.getByText("Hidden accounts")));

    const drawer = within(screen.getByTestId("drawer-body"));

    expect(drawer.getByRole("heading", { name: "Hidden accounts" })).toBeVisible();
    expect(drawer.getByText(hidden.label)).toBeVisible();
    expect(screen.queryByText(visible.label)).not.toBeInTheDocument();
  });
});
