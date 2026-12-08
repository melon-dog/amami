import { AnimationsCard } from "./AnimationsCard";
import { act, render, screen, userEvent } from "../../../mocks/testUtils";

describe("<AnimationsCard />", () => {
  it("toggles the animations preference", async () => {
    const user = userEvent.setup();
    const { store } = render(<AnimationsCard />);
    const toggle = screen.getByRole("switch", { name: "Animations" });

    expect(toggle).toHaveAttribute("aria-checked", "true");

    await act(() => user.click(toggle));

    expect(toggle).toHaveAttribute("aria-checked", "false");
    expect(store.getState().settings.animationsEnabled).toBe(false);
  });
});
