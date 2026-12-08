import { mockMnemonicAccount } from "@amami/core";
import {
  type AmamiStore,
  accountsActions,
  addTestAccount,
  makeStore,
  mockToast,
} from "@amami/state";

import { HiddenAccountsDrawerBody } from "./HiddenAccountsDrawerBody";
import { act, render, screen, userEvent } from "../../mocks/testUtils";

let store: AmamiStore;

beforeEach(() => {
  store = makeStore();
});

describe("<HiddenAccountsDrawerBody />", () => {
  it("lists hidden accounts and shows them again", async () => {
    const user = userEvent.setup();
    const visible = mockMnemonicAccount(0);
    const hidden = mockMnemonicAccount(1);
    addTestAccount(store, visible);
    addTestAccount(store, hidden);
    store.dispatch(accountsActions.setAccountHidden({ pkh: hidden.address.pkh, hidden: true }));

    render(<HiddenAccountsDrawerBody />, { store });

    expect(screen.getByText(hidden.label)).toBeInTheDocument();
    expect(screen.queryByText(visible.label)).not.toBeInTheDocument();

    await act(() => user.click(screen.getByRole("button", { name: "Unhide" })));

    expect(store.getState().accounts.hiddenAccounts).toEqual([]);
    expect(screen.queryByText(hidden.label)).not.toBeInTheDocument();
    expect(screen.getByText("No hidden accounts.")).toBeInTheDocument();
    expect(mockToast).toHaveBeenCalledWith(
      expect.objectContaining({ title: "Account unhidden" })
    );
  });

  it("shows an empty state when there are no hidden accounts", () => {
    addTestAccount(store, mockMnemonicAccount(0));

    render(<HiddenAccountsDrawerBody />, { store });

    expect(screen.getByText("No hidden accounts.")).toBeInTheDocument();
  });
});
