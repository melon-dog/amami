import { mockMnemonicAccount } from "@amami/core";
import { truncateMiddle } from "@amami/tezos";

import { CopyableAddress } from "./CopyableText";
import { render, screen, userEvent } from "../mocks/testUtils";

describe("<CopyableAddress />", () => {
  it("copies the address and shows inline confirmation", async () => {
    const user = userEvent.setup();
    const pkh = mockMnemonicAccount(0).address.pkh;
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText },
    });

    render(<CopyableAddress formatAddress={false} pkh={pkh} truncateLength={21} />);

    await user.click(screen.getByRole("button", { name: "Copy address" }));

    expect(writeText).toHaveBeenCalledWith(pkh);
    expect(screen.getByText(truncateMiddle(pkh, 21), { exact: true })).toBeVisible();
    expect(await screen.findByText("Copied", { exact: true })).toBeVisible();
    expect(screen.queryByText("Address copied to clipboard")).not.toBeInTheDocument();
  });
});
