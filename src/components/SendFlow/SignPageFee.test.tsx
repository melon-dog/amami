import { render, screen } from "../../mocks/testUtils";
import { SignPageFee } from "./SignPageFee";

describe("<SignPageFee />", () => {
  it("displays the fee in tez", () => {
    render(<SignPageFee fee={1234567} />);

    expect(screen.getByTestId("fee")).toHaveTextContent("1.234567");
    expect(screen.queryByTestId("fee-loading")).not.toBeInTheDocument();
  });

  it("shows a spinner instead of the fee label while re-estimating", () => {
    render(<SignPageFee fee={1234567} isLoading />);

    expect(screen.queryByText("Fee:")).not.toBeInTheDocument();
    expect(screen.getByTestId("fee-loading")).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveClass("opacity-60");
    expect(screen.queryByTestId("fee")).not.toBeInTheDocument();
  });

  it("keeps the row height while loading to avoid layout shifts", () => {
    const { container } = render(<SignPageFee fee={1234567} isLoading />);

    expect(container.firstChild).toHaveClass("block-5");
    expect(screen.getByTestId("fee-loading")).toHaveClass("block-5");
  });

  it("shows the new fee when loading finishes", () => {
    const { rerender } = render(<SignPageFee fee={1234567} isLoading />);

    rerender(<SignPageFee fee={2345678} />);

    expect(screen.queryByTestId("fee-loading")).not.toBeInTheDocument();
    expect(screen.getByTestId("fee")).toHaveTextContent("2.345678");
  });
});
