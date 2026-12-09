import { mockMnemonicAccount } from "@amami/core";
import { type AmamiStore, addTestAccount, makeStore, mockToast } from "@amami/state";

import { ConnectOrCreate } from "./ConnectOrCreate";
import { act, render, screen, userEvent } from "../../../mocks/testUtils";

const goToStepMock = vi.fn();

const fixture = () => <ConnectOrCreate goToStep={goToStepMock} />;

let store: AmamiStore;

beforeEach(() => {
  store = makeStore();
  goToStepMock.mockClear();
  mockToast.mockClear();
});

describe("<ConnectOrCreate />", () => {
  test("Create new Account", async () => {
    const user = userEvent.setup();
    render(fixture(), { store });

    const confirmBtn = screen.getByRole("button", {
      name: "Create a new Account",
    });
    await act(() => user.click(confirmBtn));

    expect(goToStepMock).toHaveBeenCalledTimes(1);
    expect(goToStepMock).toHaveBeenCalledWith({ type: "notice" });
  });

  test("I already have a wallet", async () => {
    const user = userEvent.setup();
    render(fixture(), { store });

    const confirmBtn = screen.getByRole("button", {
      name: "I already have a wallet",
    });
    await act(() => user.click(confirmBtn));

    expect(goToStepMock).toHaveBeenCalledTimes(1);
    expect(goToStepMock).toHaveBeenCalledWith({ type: "connectOptions" });
  });

  test("offers Google social login", async () => {
    const user = userEvent.setup();
    render(fixture(), { store });

    expect(screen.getByText("Continue with social")).toBeInTheDocument();
    await act(() => user.click(screen.getByTestId("login-button-google")));

    expect(goToStepMock).toHaveBeenCalledWith({ type: "socialPassphrase", provider: "google" });
  });

  test("offers X social login", async () => {
    const user = userEvent.setup();
    render(fixture(), { store });

    await act(() => user.click(screen.getByTestId("login-button-twitter")));

    expect(goToStepMock).toHaveBeenCalledWith({ type: "socialPassphrase", provider: "twitter" });
  });

  test("blocks Google when a Google wallet already exists", async () => {
    const user = userEvent.setup();
    addTestAccount(
      store,
      mockMnemonicAccount(0, { socialProvider: "google", socialId: "google-user-id" })
    );
    render(fixture(), { store });

    await act(() => user.click(screen.getByTestId("login-button-google")));

    expect(goToStepMock).not.toHaveBeenCalled();
    expect(mockToast).toHaveBeenCalledWith({
      description: "You have already authenticated with Google.",
      status: "error",
      title: "Already authenticated",
    });
  });

  test("blocks X when an X wallet already exists", async () => {
    const user = userEvent.setup();
    addTestAccount(
      store,
      mockMnemonicAccount(0, { socialProvider: "twitter", socialId: "twitter-user-id" })
    );
    render(fixture(), { store });

    await act(() => user.click(screen.getByTestId("login-button-twitter")));

    expect(goToStepMock).not.toHaveBeenCalled();
    expect(mockToast).toHaveBeenCalledWith({
      description: "You have already authenticated with X.",
      status: "error",
      title: "Already authenticated",
    });
  });
});
