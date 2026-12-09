import { mockMnemonicAccount } from "@amami/core";
import { type AmamiStore, addTestAccount, makeStore, mockToast } from "@amami/state";

import { ConnectOrCreate } from "./ConnectOrCreate";
import { act, render, screen, userEvent, waitFor } from "../../../mocks/testUtils";

const goToStepMock = vi.fn();
const getSocialProvidersMock = vi.fn();

const fixture = () => <ConnectOrCreate goToStep={goToStepMock} />;

let store: AmamiStore;

beforeEach(() => {
  store = makeStore();
  goToStepMock.mockClear();
  mockToast.mockClear();
  getSocialProvidersMock.mockReset();
  getSocialProvidersMock.mockResolvedValue(["google", "twitter"]);
  Object.defineProperty(window, "electronAPI", {
    configurable: true,
    value: { getSocialProviders: getSocialProvidersMock },
  });
});

afterEach(() => {
  delete (window as { electronAPI?: unknown }).electronAPI;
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

    expect(await screen.findByText("Continue with social")).toBeInTheDocument();
    const googleButton = await screen.findByTestId("login-button-google");
    await act(() => user.click(googleButton));

    expect(goToStepMock).toHaveBeenCalledWith(
      expect.objectContaining({
        type: "socialPassphrase",
        provider: "google",
        passphrase: expect.any(String),
      })
    );
  });

  test("offers X social login", async () => {
    const user = userEvent.setup();
    render(fixture(), { store });

    const twitterButton = await screen.findByTestId("login-button-twitter");
    await act(() => user.click(twitterButton));

    expect(goToStepMock).toHaveBeenCalledWith(
      expect.objectContaining({
        type: "socialPassphrase",
        provider: "twitter",
        passphrase: expect.any(String),
      })
    );
  });

  test("shows only the configured providers", async () => {
    getSocialProvidersMock.mockResolvedValue(["google"]);
    render(fixture(), { store });

    expect(await screen.findByTestId("login-button-google")).toBeInTheDocument();
    expect(screen.queryByTestId("login-button-twitter")).not.toBeInTheDocument();
  });

  test("hides social login when no providers are configured", async () => {
    getSocialProvidersMock.mockResolvedValue([]);
    render(fixture(), { store });

    await waitFor(() => expect(getSocialProvidersMock).toHaveBeenCalled());
    expect(screen.queryByText("Continue with social")).not.toBeInTheDocument();
    expect(screen.queryByTestId("login-button-google")).not.toBeInTheDocument();
    expect(screen.queryByTestId("login-button-twitter")).not.toBeInTheDocument();
  });

  test("hides social login when the desktop API is unavailable", () => {
    delete (window as { electronAPI?: unknown }).electronAPI;
    render(fixture(), { store });

    expect(screen.queryByText("Continue with social")).not.toBeInTheDocument();
    expect(getSocialProvidersMock).not.toHaveBeenCalled();
  });

  test("blocks Google when a Google wallet already exists", async () => {
    const user = userEvent.setup();
    addTestAccount(
      store,
      mockMnemonicAccount(0, { socialProvider: "google", socialId: "google-user-id" })
    );
    render(fixture(), { store });

    const googleButton = await screen.findByTestId("login-button-google");
    await act(() => user.click(googleButton));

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

    const twitterButton = await screen.findByTestId("login-button-twitter");
    await act(() => user.click(twitterButton));

    expect(goToStepMock).not.toHaveBeenCalled();
    expect(mockToast).toHaveBeenCalledWith({
      description: "You have already authenticated with X.",
      status: "error",
      title: "Already authenticated",
    });
  });
});
