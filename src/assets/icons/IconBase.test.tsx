import { render, screen } from "../../mocks/testUtils";
import { GearIcon } from "./Gear";

describe("<GearIcon />", () => {
  it("renders with the default icon size and fill", () => {
    render(<GearIcon data-testid="icon" />);

    const icon = screen.getByTestId("icon");
    expect(icon).toHaveAttribute("width", "24");
    expect(icon).toHaveAttribute("height", "24");
    expect(icon).toHaveAttribute("fill", "none");
  });

  it("allows overriding the size", () => {
    render(<GearIcon data-testid="icon" width={32} height={32} />);

    const icon = screen.getByTestId("icon");
    expect(icon).toHaveAttribute("width", "32");
    expect(icon).toHaveAttribute("height", "32");
  });

  it("keeps custom classes", () => {
    render(<GearIcon data-testid="icon" className="block-4 inline-4" />);

    expect(screen.getByTestId("icon")).toHaveClass("block-4", "inline-4");
  });

  it("applies style props to the svg", () => {
    render(
      <GearIcon
        data-testid="icon"
        borderRadius="4px"
        paddingX="10px"
        paddingY="12px"
      />
    );

    expect(screen.getByTestId("icon")).toHaveStyle({
      borderRadius: "4px",
      paddingLeft: "10px",
      paddingRight: "10px",
      paddingTop: "12px",
      paddingBottom: "12px",
    });
  });
});
