import { mockImplicitAccount, mockMnemonicAccount } from "@amami/core";
import { addTestAccounts, makeStore } from "@amami/state";
import { getCombinedOperations, getRelatedTokenTransfers } from "@amami/tzkt";

import { HomeView } from "./HomeView";
import { fireEvent, render, screen } from "../../mocks/testUtils";

vi.mock("@amami/tzkt", async () => ({
  ...(await vi.importActual("@amami/tzkt")),
  getCombinedOperations: vi.fn(),
  getRelatedTokenTransfers: vi.fn(),
}));

describe("<HomeView />", () => {
  test("Clicking an account tile displays Account card drawer and marks account as selected", async () => {
    const store = makeStore();
    addTestAccounts(store, [
      mockMnemonicAccount(0),
      mockMnemonicAccount(1),
      mockMnemonicAccount(2),
    ]);
    vi.mocked(getCombinedOperations).mockResolvedValue([]);
    vi.mocked(getRelatedTokenTransfers).mockResolvedValue([]);

    render(<HomeView />, { store });

    const el = screen.getByTestId("account-tile-" + mockImplicitAccount(1).address.pkh);
    fireEvent.click(el);

    const accountCard = await screen.findByTestId(
      "account-card-" + mockImplicitAccount(1).address.pkh
    );
    await screen.findByTestId("account-tile-" + mockImplicitAccount(1).address.pkh + "-selected");

    expect(accountCard.closest("dialog")).toHaveFocus();
    expect(screen.getByTestId("derivation-info-button")).not.toHaveFocus();

    // The panel, not the card, paints the gradient so it reaches the top and
    // the scrollbar gutter without leaving strips behind.
    expect(accountCard.getAttribute("style")).toBeNull();
    expect(accountCard.parentElement?.getAttribute("style")).toContain("radial-gradient");
  });
});
