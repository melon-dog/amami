import { type AmamiStore, accountsActions, makeStore } from "@amami/state";

import { SocialPassphraseDrawerCard } from "./SocialPassphraseDrawerCard";
import { act, render, screen, userEvent } from "../../../mocks/testUtils";

let store: AmamiStore;

beforeEach(() => {
  store = makeStore();
});

describe("<SocialPassphraseDrawerCard />", () => {
  it("is hidden when no social passphrase is configured", () => {
    render(<SocialPassphraseDrawerCard />, { store });

    expect(screen.queryByText("Social Passphrase")).not.toBeInTheDocument();
  });

  it("opens the drawer with the reveal and change options", async () => {
    store.dispatch(accountsActions.setSocialPassphrase({ encrypted: "encrypted" as any }));
    const user = userEvent.setup();
    render(<SocialPassphraseDrawerCard />, { store });

    await act(() => user.click(screen.getByText("Social Passphrase")));

    expect(screen.getByTestId("drawer-body")).toBeVisible();
    expect(screen.getByText("Reveal Social Passphrase")).toBeInTheDocument();
    expect(screen.getByText("Change Social Passphrase")).toBeInTheDocument();
  });
});
