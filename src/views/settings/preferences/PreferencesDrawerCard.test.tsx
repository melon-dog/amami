import { PreferencesDrawerCard } from "./PreferencesDrawerCard";
import { act, render, screen, userEvent } from "../../../mocks/testUtils";

describe("<PreferencesDrawerCard />", () => {
  it("opens the drawer with the options grouped by category", async () => {
    const user = userEvent.setup();
    render(<PreferencesDrawerCard />);

    await act(() => user.click(screen.getByText("Preferences")));

    expect(screen.getByRole("heading", { name: "Appearance" })).toBeVisible();
    expect(screen.getByRole("heading", { name: "Navigation" })).toBeVisible();
    expect(screen.getByRole("switch", { name: "Animations" })).toBeVisible();
    expect(screen.getByRole("switch", { name: "NFTs" })).toBeVisible();
  });

  it("updates the app options", async () => {
    const user = userEvent.setup();
    const { store } = render(<PreferencesDrawerCard />);

    await act(() => user.click(screen.getByText("Preferences")));

    await act(() => user.click(screen.getByRole("switch", { name: "Animations" })));

    expect(store.getState().settings.animationsEnabled).toBe(false);

    await act(() => user.click(screen.getByRole("switch", { name: "NFTs" })));

    expect(store.getState().settings.hiddenSections).toEqual(["/nfts"]);

    expect(screen.queryByRole("switch", { name: "Accounts" })).not.toBeInTheDocument();
    expect(screen.queryByRole("switch", { name: "Settings" })).not.toBeInTheDocument();
  });
});
