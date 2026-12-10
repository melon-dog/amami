import { act, render, screen, userEvent } from "./mocks/testUtils";
import { WelcomeScreen } from "./WelcomeScreen";

describe("<WelcomeScreen />", () => {
  it("displays slider items", () => {
    render(<WelcomeScreen />);
    expect(screen.getByTestId("slide-1")).toBeInTheDocument();
    expect(screen.getByTestId("slide-2")).toBeInTheDocument();
    expect(screen.getByTestId("slide-3")).toBeInTheDocument();
  });

  it("shows the migration error and retries", async () => {
    const user = userEvent.setup();
    const onRetry = vi.fn();
    render(<WelcomeScreen migrationError="Migration failed" onRetryMigration={onRetry} />);

    expect(screen.getByTestId("legacy-migration-error")).toBeVisible();

    await act(() => user.click(screen.getByRole("button", { name: "Retry" })));

    expect(onRetry).toHaveBeenCalledTimes(1);
  });
});
