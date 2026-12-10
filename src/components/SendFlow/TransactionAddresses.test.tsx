import { mockImplicitAccount } from "@amami/core";

import { render, screen } from "../../mocks/testUtils";
import { TransactionAddresses } from "./TransactionAddresses";

describe("<TransactionAddresses />", () => {
  it("uses compact labels and shows transfer direction", () => {
    render(
      <TransactionAddresses
        recipient={mockImplicitAccount(1).address}
        sender={mockImplicitAccount(0).address}
      />
    );

    expect(screen.getByText("From")).toHaveClass("font-mono", "text-xs");
    expect(screen.getByText("To")).toHaveClass("font-mono", "text-xs");
    expect(screen.getByTestId("arrow-down-icon")).toBeInTheDocument();
  });
});
