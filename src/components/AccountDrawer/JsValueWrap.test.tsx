import { JsValueWrap } from "./JsValueWrap";
import { render, screen } from "../../mocks/testUtils";

describe("<JsValueWrap />", () => {
  it("renders formatted and highlighted JSON", () => {
    const value = { name: "Tezzardz", count: 2 };
    const { container } = render(<JsValueWrap value={value} />);

    expect(container.querySelector("pre")?.textContent).toBe(JSON.stringify(value, null, 2));
    expect(screen.getByText('"name"')).toHaveClass("text-blue-light");
    expect(screen.getByText("2")).toHaveClass("text-orange-light");
  });

  it("respects the space prop", () => {
    const value = { nested: { name: "Tezzardz" } };
    const { container } = render(<JsValueWrap space={1} value={value} />);

    expect(container.querySelector("pre")?.textContent).toBe(JSON.stringify(value, null, 1));
  });

  it("handles values without a JSON representation", () => {
    const { container } = render(<JsValueWrap value={undefined} />);

    expect(container.querySelector("pre")?.textContent).toBe("");
  });

  it("merges the passed className", () => {
    const { container } = render(
      <JsValueWrap className="overflow-auto max-block-50" value={{ name: "Tezzardz" }} />
    );

    expect(container.querySelector("div")).toHaveClass("overflow-auto", "max-block-50");
  });
});
