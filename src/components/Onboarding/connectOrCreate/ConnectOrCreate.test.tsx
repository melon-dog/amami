import { ConnectOrCreate } from "./ConnectOrCreate";
import { act, render, screen, userEvent } from "../../../mocks/testUtils";

const goToStepMock = vi.fn();

const fixture = () => <ConnectOrCreate goToStep={goToStepMock} />;

describe("<ConnectOrCreate />", () => {
  test("Create new Account", async () => {
    const user = userEvent.setup();
    render(fixture());

    const confirmBtn = screen.getByRole("button", {
      name: "Create a new Account",
    });
    await act(() => user.click(confirmBtn));

    expect(goToStepMock).toHaveBeenCalledTimes(1);
    expect(goToStepMock).toHaveBeenCalledWith({ type: "notice" });
  });

  test("I already have a wallet", async () => {
    const user = userEvent.setup();
    render(fixture());

    const confirmBtn = screen.getByRole("button", {
      name: "I already have a wallet",
    });
    await act(() => user.click(confirmBtn));

    expect(goToStepMock).toHaveBeenCalledTimes(1);
    expect(goToStepMock).toHaveBeenCalledWith({ type: "connectOptions" });
  });

  test("offers Google social login", async () => {
    const user = userEvent.setup();
    render(fixture());

    expect(screen.getByText("Continue with social")).toBeInTheDocument();
    await act(() => user.click(screen.getByTestId("login-button-google")));

    expect(goToStepMock).toHaveBeenCalledWith({ type: "socialPassphrase", provider: "google" });
  });

  test("offers X social login", async () => {
    const user = userEvent.setup();
    render(fixture());

    await act(() => user.click(screen.getByTestId("login-button-twitter")));

    expect(goToStepMock).toHaveBeenCalledWith({ type: "socialPassphrase", provider: "twitter" });
  });
});
