import { type SecretKeyAccount, mockSecretKeyAccount } from "@amami/core";
import { type EncryptedData } from "@amami/crypto";
import { makeStore, mockToast } from "@amami/state";
import { mockBlsSecretKey } from "@amami/tezos";

import { ShowTz4Backup } from "./ShowTz4Backup";
import { act, render, screen, userEvent, waitFor } from "../../../mocks/testUtils";

const onClose = vi.fn();

const account: SecretKeyAccount = {
  ...mockSecretKeyAccount(0, "tz4 Address"),
  curve: "bls",
  pk: "BLpk1rPfngULBtgaEaGYT3ympFNz5cRY4gQFqEjfJVLX4Y9FC3KpdbgcdGsFSGNqUEuV7JUaFLDc",
  proof: "BLsigProof",
};

const encryptedSecretKey: EncryptedData = {
  iv: "00",
  salt: "00",
  data: "00",
};

const fixture = () => (
  <ShowTz4Backup
    account={account}
    encryptedSecretKey={encryptedSecretKey}
    onClose={onClose}
    secretKey={mockBlsSecretKey}
  />
);

beforeEach(() => {
  onClose.mockClear();
  mockToast.mockClear();
  Object.defineProperty(window, "electronAPI", {
    configurable: true,
    value: {
      clipboardClear: vi.fn(),
      clipboardWriteText: vi.fn(),
    },
  });
});

describe("<ShowTz4Backup />", () => {
  it("links to the tz4 guide on the same line as the ownership warning", () => {
    render(fixture());

    const learnMore = screen.getByRole("link", {
      name: "Learn more about tz4 addresses",
    });
    expect(learnMore).toBeVisible();
    expect(learnMore).toHaveAttribute("href", "https://amami.jtez.xyz/tz4");
    expect(learnMore).toHaveAttribute("target", "_blank");

    const warning = screen.getByText("Anyone with this key controls the tz4 address.");
    expect(warning.parentElement).toBe(learnMore.parentElement);
    expect(warning.parentElement).toHaveClass("flex");
    expect(warning.parentElement).not.toHaveClass("flex-col");
    expect(learnMore.previousElementSibling).toBe(warning);
  });

  it("masks the secret key with as many characters as the key has", () => {
    render(fixture());

    expect(screen.getByTestId("tz4-secret-key")).toHaveTextContent(
      "*".repeat(mockBlsSecretKey.length)
    );
  });

  it("groups the secret key into blocks without changing its value", async () => {
    const user = userEvent.setup();
    render(fixture());

    const field = screen.getByTestId("tz4-secret-key");
    expect(screen.getByText("Secret key · tz4 (BLS)")).toBeVisible();
    expect(field.children).toHaveLength(Math.ceil(mockBlsSecretKey.length / 6));

    await act(() => user.click(screen.getByTestId("show-tz4-secret-key-button")));

    expect(field).toHaveTextContent(mockBlsSecretKey);
  });

  it("keeps the reveal toggle inside the secret field with an accessible state", async () => {
    const user = userEvent.setup();
    render(fixture());

    const toggle = screen.getByTestId("show-tz4-secret-key-button");
    expect(screen.getByTestId("tz4-secret-box")).toContainElement(toggle);
    expect(toggle).toHaveAttribute("aria-label", "Show secret key");
    expect(toggle).toHaveAttribute("aria-pressed", "false");

    await act(() => user.click(toggle));

    expect(toggle).toHaveAttribute("aria-label", "Hide secret key");
    expect(toggle).toHaveAttribute("aria-pressed", "true");
  });

  it("announces whether the secret key is hidden", async () => {
    const user = userEvent.setup();
    render(fixture());

    const status = screen.getByRole("status");
    expect(status).toHaveTextContent("Secret key hidden");

    await act(() => user.click(screen.getByTestId("show-tz4-secret-key-button")));

    expect(status).toHaveTextContent("Secret key shown");
  });

  it("hides the secret key until the user reveals it", async () => {
    const user = userEvent.setup();
    render(fixture());

    expect(screen.getByTestId("tz4-secret-key")).toHaveTextContent(
      "*".repeat(mockBlsSecretKey.length)
    );
    expect(screen.queryByText(mockBlsSecretKey)).not.toBeInTheDocument();

    await act(() => user.click(screen.getByTestId("show-tz4-secret-key-button")));

    expect(screen.getByTestId("tz4-secret-key")).toHaveTextContent(mockBlsSecretKey);
  });

  it("copies the secret key to the clipboard", async () => {
    const user = userEvent.setup();
    render(fixture());

    await act(() => user.click(screen.getByRole("button", { name: "Copy to clipboard" })));

    expect(window.electronAPI.clipboardWriteText).toHaveBeenCalledWith(
      mockBlsSecretKey,
      true
    );
  });

  it("requires explicit confirmation and only then persists the account", async () => {
    const user = userEvent.setup();
    const store = makeStore();
    render(fixture(), { store });

    const confirmButton = screen.getByRole("button", { name: "Continue" });
    expect(confirmButton).toBeDisabled();

    await act(() => user.click(screen.getByRole("checkbox")));
    expect(confirmButton).toBeEnabled();
    expect(store.getState().accounts.items).toEqual([]);
    expect(store.getState().accounts.secretKeys).toEqual({});

    await act(() => user.click(confirmButton));

    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
    expect(store.getState().accounts.items).toEqual([account]);
    expect(store.getState().accounts.secretKeys[account.address.pkh]).toEqual(
      encryptedSecretKey
    );
    expect(mockToast).toHaveBeenCalledWith({
      description: "tz4 address created!",
      status: "success",
    });
  });
});
