import { render, screen } from "@testing-library/react";

import { TermsView } from "./TermsView";

describe("TermsView", () => {
  it("renders the terms content and contact link", () => {
    render(<TermsView />);

    expect(screen.getByRole("heading", { level: 1, name: "Terms of Service" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Your responsibilities" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "support@amami.jtez.xyz" })).toHaveAttribute(
      "href",
      "mailto:support@amami.jtez.xyz"
    );
    expect(screen.getByRole("link", { name: "SIL Open Font License 1.1" })).toHaveAttribute(
      "href",
      "/fonts/OFL.txt"
    );
    expect(document.title).toBe("Terms of Service — Amami");
  });
});
