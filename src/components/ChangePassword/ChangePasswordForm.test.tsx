import { Dialog, Portal } from "@amami/components";

import { ChangePasswordForm } from "./ChangePasswordForm";
import { fireEvent, render, screen, waitFor } from "../../mocks/testUtils";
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
      expect(screen.getByLabelText("Current Master Password")).toHaveValue("");
    });

    it("is required", async () => {
      render(fixture());

      fireEvent.blur(screen.getByLabelText("Current Master Password"));

      await waitFor(() => {
        expect(screen.getByTestId("current-password-error")).toHaveTextContent(
          "Current master password is required"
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
          "New master password is required"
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
          "Master password must be at least 12 characters long"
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
          "Your new master passwords do not match"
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
        expect(screen.getByRole("button", { name: "Update Master Password" })).toBeEnabled();
      });
    });
  });
});
