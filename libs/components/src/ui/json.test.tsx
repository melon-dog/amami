import { render, screen } from "../testUtils";
import { JsonFrame, JsonHighlight, JsonViewer, tokenizeJson } from "./json";

describe("tokenizeJson", () => {
  it("classifies JSON tokens", () => {
    const json = JSON.stringify({
      name: "Tezzardz",
      count: 2,
      active: true,
      extra: null,
      list: ["item"],
    });

    expect(tokenizeJson(json)).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ type: "punctuation", value: "{" }),
        expect.objectContaining({ type: "key", value: '"name"' }),
        expect.objectContaining({ type: "string", value: '"Tezzardz"' }),
        expect.objectContaining({ type: "number", value: "2" }),
        expect.objectContaining({ type: "boolean", value: "true" }),
        expect.objectContaining({ type: "null", value: "null" }),
      ])
    );
  });

  it("handles escaped quotes inside strings", () => {
    const tokens = tokenizeJson('{"text":"a \\"quoted\\" value"}');

    expect(tokens).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ type: "key", value: '"text"' }),
        expect.objectContaining({ type: "string", value: '"a \\"quoted\\" value"' }),
      ])
    );
  });
});

describe("<JsonHighlight />", () => {
  const value = { name: "Tezzardz", count: 2, active: true, extra: null };
  const json = JSON.stringify(value, null, 2);

  it("preserves the exact JSON text", () => {
    const { container } = render(
      <pre>
        <JsonHighlight json={json} />
      </pre>
    );

    expect(container.querySelector("pre")?.textContent).toBe(json);
  });

  it("colors the different token types", () => {
    render(
      <pre>
        <JsonHighlight json={json} />
      </pre>
    );

    expect(screen.getByText('"name"')).toHaveClass("text-text");
    expect(screen.getByText('"Tezzardz"')).toHaveClass("text-syntax-string");
    expect(screen.getByText("2")).toHaveClass("text-syntax-number");
    expect(screen.getByText("true")).toHaveClass("text-syntax-boolean");
    expect(screen.getByText("null")).toHaveClass("text-text-subtle");
  });
});

describe("<JsonViewer />", () => {
  it("renders a value as formatted JSON", () => {
    const value = { name: "Tezzardz", count: 2 };
    const { container } = render(<JsonViewer value={value} />);

    expect(container.querySelector("pre")?.textContent).toBe(JSON.stringify(value, null, 2));
  });

  it("honours the space prop", () => {
    const value = { nested: { name: "Tezzardz" } };
    const { container } = render(<JsonViewer space={1} value={value} />);

    expect(container.querySelector("pre")?.textContent).toBe(JSON.stringify(value, null, 1));
  });

  it("prefers a raw json string over the value", () => {
    const { container } = render(<JsonViewer json='{"raw":true}' value={{ ignored: true }} />);

    expect(container.querySelector("pre")?.textContent).toBe('{"raw":true}');
  });

  it("renders nothing for values without a JSON representation", () => {
    const { container } = render(<JsonViewer value={undefined} />);

    expect(container.querySelector("pre")?.textContent).toBe("");
  });
});

describe("<JsonFrame />", () => {
  it("applies the requested max height and scrolls", () => {
    render(
      <JsonFrame data-testid="frame" maxHeight="sm">
        content
      </JsonFrame>
    );

    expect(screen.getByTestId("frame")).toHaveClass("overflow-y-auto", "max-block-50");
  });
});
