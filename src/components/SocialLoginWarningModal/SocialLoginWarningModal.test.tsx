import { type AmamiStore, makeStore } from "@amami/state";

import { SocialLoginWarningModal } from "./SocialLoginWarningModal";
import {
  act,
  dynamicModalContextMock,
  render,
  screen,
  userEvent,
  waitFor,
} from "../../mocks/testUtils";

let store: AmamiStore;

beforeEach(() => {
  store = makeStore();
});

describe("<SocialLoginWarningModal />", () => {
  it("renders the modal with correct title and content", async () => {
    render(<SocialLoginWarningModal />, { store });

    await waitFor(() => {
      expect(screen.getByText("Important notice about your social account wallet")).toBeVisible();
    });

    expect(
      screen.getByText(
        "Social wallets created by older versions of Amami are no longer supported. If you still have one, restore it from its seed phrase or a backup file; it can no longer sign transactions through this App. Google social wallets created now use the new social passphrase flow."
      )
    ).toBeVisible();
  });

  it("disables 'Continue' button when checkbox is not checked", () => {
    render(<SocialLoginWarningModal />, { store });

    const button = screen.getByRole("button", { name: "Continue" });
    expect(button).toBeDisabled();
  });

  it("enables 'Continue' button when checkbox is checked", async () => {
    const user = userEvent.setup();
    render(<SocialLoginWarningModal />, { store });

    const checkbox = screen.getByRole("checkbox", {
      name: "I understand and accept the risks.",
    });
    await act(() => user.click(checkbox));

    const continueButton = screen.getByRole("button", { name: "Continue" });
    expect(continueButton).toBeEnabled();
  });

  it("sets localStorage and closes modal when 'Continue' is clicked", async () => {
    const { onClose } = dynamicModalContextMock;
    const user = userEvent.setup();
    render(<SocialLoginWarningModal />, { store });

    const checkbox = screen.getByRole("checkbox", {
      name: "I understand and accept the risks.",
    });
    await act(() => user.click(checkbox));

    const continueButton = screen.getByRole("button", { name: "Continue" });
    await act(() => user.click(continueButton));

    await waitFor(() => {
      expect(store.getState().accounts.alerts.isSocialLoginWarningShown).toBe(true);
    });

    expect(onClose).toHaveBeenCalled();
  });

  it("toggles checkbox state correctly", async () => {
    const user = userEvent.setup();
    render(<SocialLoginWarningModal />, { store });

    const checkbox = screen.getByRole("checkbox", {
      name: "I understand and accept the risks.",
    });

    expect(checkbox).not.toBeChecked();

    await act(() => user.click(checkbox));
    expect(checkbox).toBeChecked();

    await act(() => user.click(checkbox));
    expect(checkbox).not.toBeChecked();
  });
});
