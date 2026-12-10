import { render, screen } from "@testing-library/react";

import { CsvSpecsView } from "./CsvSpecsView";

describe("CsvSpecsView", () => {
  it("documents the supported CSV formats and validation rules", () => {
    render(<CsvSpecsView />);

    expect(screen.getByRole("heading", { level: 1, name: "CSV file specs" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "File format" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Tez transfers" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Token transfers" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Validation" })).toBeInTheDocument();

    expect(screen.getByText(/must not contain a header row/i)).toBeInTheDocument();
    expect(screen.getByText(/each row must have exactly 2 values/i)).toBeInTheDocument();
    expect(screen.getByText(/a token transfer requires a non-empty/i)).toBeInTheDocument();
    expect(screen.getByText(/tz1VSUr8wwNhLAzempoch5d6hLRiTh8Cjcjb,1.5/)).toBeInTheDocument();
    expect(document.title).toBe("CSV file specs — Amami");
  });
});
