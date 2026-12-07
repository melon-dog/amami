import { JsonHighlight, tokenizeJson } from "./JsonHighlight";
import { render, screen } from "../../mocks/testUtils";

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

    expect(screen.getByText('"name"')).toHaveClass("text-blue-light");
    expect(screen.getByText('"Tezzardz"')).toHaveClass("text-green");
    expect(screen.getByText("2")).toHaveClass("text-orange-light");
    expect(screen.getByText("true")).toHaveClass("text-orange");
    expect(screen.getByText("null")).toHaveClass("text-gray-450");
  });
});
