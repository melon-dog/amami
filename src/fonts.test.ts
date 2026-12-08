import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const readSource = (file: string) => readFileSync(resolve(process.cwd(), file), "utf8");

const firstFamily = (value: string) => value.split(",")[0].trim();

describe("fonts", () => {
  it("loads every UI font from a bundled npm package", () => {
    const fonts = readSource("src/fonts.ts");

    expect(fonts).toContain('"@fontsource-variable/inter"');
    expect(fonts).toContain('"@fontsource-variable/source-code-pro"');
  });

  it("uses a bundled family as the first entry of every font token", () => {
    const css = readSource("src/index.css");
    const token = (name: string) => css.match(new RegExp(`--${name}:\\s*([^;]+);`))?.[1];

    expect(firstFamily(token("font-sans") ?? "")).toBe('"Inter Variable"');
    expect(firstFamily(token("font-mono") ?? "")).toBe('"Source Code Pro Variable"');
  });
});
