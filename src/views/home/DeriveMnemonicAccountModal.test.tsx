import { makeStore } from "@amami/state";

import { DeriveMnemonicAccountModal } from "./DeriveMnemonicAccountModal";
import { render, screen, userEvent } from "../../mocks/testUtils";

const MOCK_FINGERPRINT = "mockFingerprint";

describe("<DeriveMnemonicAccountModal />", () => {
  it("advances to the password step when the account name is empty", async () => {
    const user = userEvent.setup();
    render(<DeriveMnemonicAccountModal fingerPrint={MOCK_FINGERPRINT} onDone={vi.fn()} />, {
      store: makeStore(),
    });

    expect(screen.getByTestId("name")).toBeInTheDocument();
    expect(screen.getByTestId("derive-count")).toHaveAttribute("max", "20");
    expect(
      screen.getByText("Name the new account derived from mockFing")
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Continue" }));

    expect(screen.getByTestId("password")).toBeInTheDocument();
    expect(screen.queryByTestId("name")).not.toBeInTheDocument();
  });
});
