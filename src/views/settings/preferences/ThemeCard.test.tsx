import { ThemeCard } from "./ThemeCard";
import { act, render, screen, userEvent } from "../../../mocks/testUtils";

describe("<ThemeCard />", () => {
  it("defaults to the classic theme", () => {
    const { store } = render(<ThemeCard />);

    expect(store.getState().settings.theme).toBe("classic");
    expect(screen.getByRole("heading", { name: "Standard contrast" })).toBeVisible();
    expect(screen.getByRole("heading", { name: "High contrast" })).toBeVisible();
  });

  it.each([
    { id: "nori", label: "Nori" },
    { id: "sushi", label: "Sushi" },
    { id: "wasabi", label: "Wasabi" },
    { id: "sake", label: "Sake" },
    { id: "fuji", label: "Fuji" },
    { id: "miso", label: "Miso" },
    { id: "ume", label: "Ume" },
    { id: "matcha", label: "Matcha" },
    { id: "sakura", label: "Sakura" },
    { id: "kohaku", label: "Kohaku" },
    { id: "sumi", label: "Sumi" },
  ])("changes the color theme to $label", async ({ id, label }) => {
    const user = userEvent.setup();
    const { store } = render(<ThemeCard />);

    await act(() => user.click(screen.getByText(label)));

    expect(store.getState().settings.theme).toBe(id);
  });
});
