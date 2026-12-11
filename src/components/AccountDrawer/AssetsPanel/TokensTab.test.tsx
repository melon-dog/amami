import { mockFA2Token, mockImplicitAccount } from "@amami/core";
import { truncateMiddle } from "@amami/tezos";

import { TokensTab } from "./TokensTab";
import { render, screen } from "../../../mocks/testUtils";

describe("<TokensTab />", () => {
  const account = mockImplicitAccount(0);

  it("uses the shared token view without repeating the account header", () => {
    const tokens = Array.from({ length: 21 }, (_, index) => ({
      ...mockFA2Token(index % 4, account, 123456),
      tokenId: String(index),
    }));

    render(<TokensTab account={account} tokens={tokens} />);

    expect(screen.getByTestId("account-tokens")).toHaveClass("bg-transparent!");
    expect(screen.getByTestId("account-tokens")).not.toHaveClass("bg-gray-900");
    expect(screen.getAllByTestId("token-tile")[0]).toHaveClass(
      "@max-3xl:grid-cols-[minmax(0,1fr)_auto]"
    );
    expect(screen.getAllByTestId("token-tile")[0]).toHaveClass("pbs-0");
    expect(screen.queryByTestId("header")).not.toBeInTheDocument();
    expect(screen.queryByTestId("account-identifier")).not.toBeInTheDocument();
    expect(screen.getAllByTestId("token-tile")).toHaveLength(tokens.length);
    const contractAddress = screen.getAllByTestId("address-pill-text")[0];
    expect(contractAddress).toHaveTextContent(truncateMiddle(tokens[0].contract, 17));
    expect(contractAddress).toHaveAttribute("title", tokens[0].contract);
    expect(contractAddress).toHaveClass("font-mono");
    expect(screen.queryByRole("link", { name: "View All" })).not.toBeInTheDocument();
  });

  it("shows the drawer empty state when the account has no tokens", () => {
    render(<TokensTab account={account} tokens={[]} />);

    expect(screen.getByTestId("empty-state-message")).toBeVisible();
    expect(screen.getByText("No tokens to show")).toBeInTheDocument();
  });
});
