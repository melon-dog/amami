import { JsValueWrap } from "./JsValueWrap";
import { render, screen } from "../../mocks/testUtils";

describe("<JsValueWrap />", () => {
  it("renders formatted and highlighted JSON", () => {
    const value = { name: "Tezzardz", count: 2 };
    const { container } = render(<JsValueWrap value={value} />);

    expect(container.querySelector("pre")?.textContent).toBe(JSON.stringify(value, null, 2));
    expect(screen.getByText('"name"')).toHaveClass("text-gray-300");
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

  it("applies the requested max height to the scroll frame", () => {
    const { container } = render(<JsValueWrap maxHeight="md" value={{ name: "Tezzardz" }} />);

    expect(container.querySelector("pre")?.parentElement).toHaveClass(
      "overflow-y-auto",
      "max-block-72"
    );
  });

  it("merges the passed className", () => {
    const { container } = render(
      <JsValueWrap className="custom-class" value={{ name: "Tezzardz" }} />
    );

    expect(container.querySelector("div")).toHaveClass("custom-class", "bg-gray-700");
  });
});
