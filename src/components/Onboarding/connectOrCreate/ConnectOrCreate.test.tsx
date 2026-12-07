import { ConnectOrCreate } from "./ConnectOrCreate";
import { act, render, screen, userEvent } from "../../../mocks/testUtils";

const goToStepMock = vi.fn();

const fixture = () => <ConnectOrCreate closeModal={vi.fn()} goToStep={goToStepMock} />;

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

  test("does not offer social login in 0.x.x", () => {
    render(fixture());

    expect(screen.queryByText("Continue with social")).not.toBeInTheDocument();
    expect(screen.queryByTestId("login-button-google")).not.toBeInTheDocument();
    expect(screen.queryByTestId("login-button-facebook")).not.toBeInTheDocument();
    expect(screen.queryByTestId("login-button-twitter")).not.toBeInTheDocument();
    expect(screen.queryByTestId("login-button-reddit")).not.toBeInTheDocument();
  });
});
