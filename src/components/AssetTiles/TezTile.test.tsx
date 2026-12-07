import { TEZ } from "@amami/tezos";

import { TezTile } from "./TezTile";
import { render, screen } from "../../mocks/testUtils";

const fixture = (tezAmount: string) => <TezTile mutezAmount={tezAmount} />;

describe("<SignPage />", () => {
  it("displays the icon", () => {
    render(fixture("1234567"));
    expect(screen.getByTestId("tez-icon")).toBeInTheDocument();
  });

  it("sizes the svg internals with attributes so the artwork renders", () => {
    render(fixture("1234567"));
    const icon = screen.getByTestId("tez-icon");
    const [background, artwork] = icon.querySelectorAll("rect");
    const pattern = icon.querySelector("pattern");
    const image = icon.querySelector("image");

    expect(background).toHaveAttribute("width", "30");
    expect(background).toHaveAttribute("height", "30");
    expect(artwork).toHaveAttribute("width", "30");
    expect(artwork).toHaveAttribute("height", "30");
    expect(pattern).toHaveAttribute("width", "1");
    expect(pattern).toHaveAttribute("height", "1");
    expect(image).toHaveAttribute("width", "122");
    expect(image).toHaveAttribute("height", "150");
  });

  describe("amount", () => {
    it("displays tez amount", () => {
      render(fixture("1234567"));
      expect(screen.getByText("1")).toBeInTheDocument();
      expect(screen.getByText(`.234567 ${TEZ}`)).toBeInTheDocument();
    });

    it("displays decimals for whole number", () => {
      render(fixture("2000000"));
      expect(screen.getByText("2")).toBeInTheDocument();
      expect(screen.getByText(`.000000 ${TEZ}`)).toBeInTheDocument();
    });
  });
});
