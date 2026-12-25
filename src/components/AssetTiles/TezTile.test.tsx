import { TEZ } from "@amami/tezos";

import { TezTile } from "./TezTile";
import { render, screen } from "../../mocks/testUtils";

const fixture = (tezAmount: string) => <TezTile mutezAmount={tezAmount} />;

describe("<SignPage />", () => {
  it("displays the icon", () => {
    render(fixture("1234567"));
    expect(screen.getByTestId("tez-icon")).toBeInTheDocument();
  });

  it("renders the vector background and tez glyph", () => {
    render(fixture("1234567"));
    const icon = screen.getByTestId("tez-icon");
    const background = icon.querySelector("rect");
    const glyph = icon.querySelector("path");

    expect(background).toHaveAttribute("width", "30");
    expect(background).toHaveAttribute("height", "30");
    expect(glyph).toHaveAttribute("d");
  });

  it("supports a compact unboxed layout", () => {
    render(<TezTile compact={true} mutezAmount="1234567" />);

    expect(screen.getByTestId("tez-icon").parentElement).not.toHaveClass("bg-surface-raised");
  });

  describe("amount", () => {
    it("displays tez amount", () => {
      render(fixture("1234567"));
      expect(screen.getByText("1")).toBeInTheDocument();
      expect(screen.getByText(`.234567 ${TEZ}`)).toBeInTheDocument();
    });

    it("does not display a decimal part for whole numbers", () => {
      render(fixture("2000000"));
      expect(screen.getByText(`2 ${TEZ}`)).toBeInTheDocument();
    });
  });
});
