import { Dialog, Portal } from "@amami/components";
import {
  type AmamiStore,
  accountsActions,
  makeStore,
  mockToast,
} from "@amami/state";
import { mockMnemonicAccount } from "@amami/core";
import { encrypt } from "@amami/crypto";
import { mnemonic1 } from "@amami/test-utils";

import { ChangePasswordForm } from "./ChangePasswordForm";
import { persistor } from "../../utils/persistor";
import { fireEvent, render, screen, waitFor } from "../../mocks/testUtils";

vi.mock("../../utils/persistor", () => ({
  persistor: { flush: vi.fn() },
}));

const fixture = () => (
  <Dialog.Root
    onOpenChange={e => {
      if (!e.open) {
      }
    }}
    open={true}
  >
    <Portal>
      <ChangePasswordForm />
    </Portal>
  </Dialog.Root>
);

describe("ChangePassword Form", () => {
  describe("currentPassword", () => {
    it("is empty by default", () => {
      render(fixture());
      expect(screen.getByLabelText("Current Password")).toHaveValue("");
    });

    it("is required", async () => {
      render(fixture());

      fireEvent.blur(screen.getByLabelText("Current Password"));

      await waitFor(() => {
        expect(screen.getByTestId("current-password-error")).toHaveTextContent(
          "Current password is required"
        );
      });
    });
  });
  describe("newPassword", () => {
    it("is empty by default", () => {
      render(fixture());

      expect(screen.getByTestId("new-password")).toHaveValue("");
    });

    it("renders the password strength bar", () => {
      render(fixture());

      expect(screen.getByTestId("password-strength-bar")).toBeInTheDocument();
    });

    it("is required", async () => {
      render(fixture());

      fireEvent.blur(screen.getByTestId("new-password"));

      await waitFor(() => {
        expect(screen.getByTestId("new-password-error")).toHaveTextContent(
          "New password is required"
        );
      });
    });

    it("requires 12 characters", async () => {
      render(fixture());

      const newPasswordInput = screen.getByTestId("new-password");
      fireEvent.change(newPasswordInput, { target: { value: "myPass" } });
      fireEvent.blur(newPasswordInput);

      await waitFor(() => {
        expect(screen.getByTestId("new-password-error")).toHaveTextContent(
          "Password must be at least 12 characters long"
        );
      });
    });
  });
  describe("newPasswordConfirmation", () => {
    it("is empty by default", () => {
      render(fixture());

      expect(screen.getByTestId("new-password-confirmation")).toHaveValue("");
    });

    it("is required", async () => {
      render(fixture());

      fireEvent.blur(screen.getByTestId("new-password-confirmation"));

      await waitFor(() => {
        expect(screen.getByTestId("new-password-confirmation-error")).toHaveTextContent(
          "Confirmation is required"
        );
      });
    });

    it("requires same password", async () => {
      render(fixture());
      const newPasswordInput = screen.getByTestId("new-password");
      const newPasswordConfirmationInput = screen.getByTestId("new-password-confirmation");

      fireEvent.change(newPasswordInput, { target: { value: "myPassword" } });
      fireEvent.change(newPasswordConfirmationInput, {
        target: { value: "myWrongPassword" },
      });
      fireEvent.blur(newPasswordConfirmationInput);

      await waitFor(() => {
        expect(screen.getByTestId("new-password-confirmation-error")).toHaveTextContent(
          "Your new passwords do not match"
        );
      });
    });
  });

  describe("Submit Button", () => {
    it("Submit Button is enabled with valid form", async () => {
      render(fixture());
      const currentPasswordInput = screen.getByTestId("current-password");
      const newPasswordInput = screen.getByTestId("new-password");
      const newPasswordConfirmationInput = screen.getByTestId("new-password-confirmation");

      fireEvent.change(currentPasswordInput, {
        target: { value: "myOldPassword" },
      });
      fireEvent.change(newPasswordInput, {
        target: { value: "myNewPassword123L!" },
      });
      fireEvent.change(newPasswordConfirmationInput, {
        target: { value: "myNewPassword123L!" },
      });

      await waitFor(() => {
        expect(screen.getByRole("button", { name: "Update Password" })).toBeEnabled();
      });
    });

    it("flushes persistence before showing the success message", async () => {
      const store: AmamiStore = makeStore();
      const account = mockMnemonicAccount(0, { seedFingerPrint: "fingerprint" });

      store.dispatch(
        accountsActions.addMnemonicAccounts({
          seedFingerprint: "fingerprint",
          accounts: [account],
          encryptedMnemonic: await encrypt(mnemonic1, "currentPassword"),
        })
      );
      vi.mocked(persistor.flush).mockResolvedValue(undefined);

      render(fixture(), { store });

      fireEvent.change(screen.getByTestId("current-password"), {
        target: { value: "currentPassword" },
      });
      fireEvent.change(screen.getByTestId("new-password"), {
        target: { value: "myNewPassword123L!" },
      });
      fireEvent.change(screen.getByTestId("new-password-confirmation"), {
        target: { value: "myNewPassword123L!" },
      });

      const updateButton = screen.getByRole("button", { name: "Update Password" });
      await waitFor(() => expect(updateButton).toBeEnabled());

      fireEvent.click(updateButton);

      await waitFor(() => expect(persistor.flush).toHaveBeenCalled());
      expect(mockToast).toHaveBeenCalledWith(
        expect.objectContaining({ description: "Password updated" })
      );
      expect(vi.mocked(persistor.flush).mock.invocationCallOrder[0]).toBeLessThan(
        mockToast.mock.invocationCallOrder[0]
      );
    });
  });
});
