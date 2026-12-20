import { ThemeCard } from "./ThemeCard";
import { act, render, screen, userEvent } from "../../../mocks/testUtils";

describe("<ThemeCard />", () => {
  it("changes the color theme", async () => {
    const user = userEvent.setup();
    const { store } = render(<ThemeCard />);

    expect(store.getState().settings.theme).toBe("classic");

    await act(() => user.click(screen.getByText("Sushi")));

    expect(store.getState().settings.theme).toBe("sushi");
  });
});
