import { mockLedgerAccount, mockMnemonicAccount } from "@amami/core";
import { Dialog, Portal } from "@amami/components";

import { InfoModal } from "./InfoModal";
import { render, screen } from "../../../mocks/testUtils";

describe("<InfoModal />", () => {
  describe.each([mockLedgerAccount(0), mockMnemonicAccount(1)])("for $type", account => {
    it("renders all fields", () => {
      render(
        <Dialog.Root
          onOpenChange={e => {
            if (!e.open) {
              vi.fn()();
            }
          }}
          open
        >
          <Portal>
            <InfoModal account={account} />
          </Portal>
        </Dialog.Root>
      );
      expect(screen.getByText("Template")).toBeVisible();
      expect(screen.getByText(account.derivationPathTemplate!)).toBeVisible();

      expect(screen.getByText("Path")).toBeVisible();
      expect(screen.getByText(account.derivationPath)).toBeVisible();

      expect(screen.getByText("Type (Curve)")).toBeVisible();
      expect(screen.getByText(account.curve)).toBeVisible();
    });

    it("skips template when it's absent", () => {
      render(
        <Dialog.Root
          onOpenChange={e => {
            if (!e.open) {
              vi.fn()();
            }
          }}
          open
        >
          <Portal>
            <InfoModal account={{ ...account, derivationPathTemplate: undefined } as any} />
          </Portal>
        </Dialog.Root>
      );
      expect(screen.queryByText("Template")).not.toBeInTheDocument();

      expect(screen.getByText("Path")).toBeVisible();
      expect(screen.getByText(account.derivationPath)).toBeVisible();

      expect(screen.getByText("Type (Curve)")).toBeVisible();
      expect(screen.getByText(account.curve)).toBeVisible();
    });
  });
});
