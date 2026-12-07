import { render, screen } from "@testing-library/react";

import { PrivacyView } from "./PrivacyView";

describe("PrivacyView", () => {
  it("renders the privacy content and contact links", () => {
    render(<PrivacyView />);

    expect(screen.getByRole("heading", { level: 1, name: "Privacy Policy" })).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Network requests and third-party services" })
    ).toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: "support@amami.jtez.xyz" })).toHaveLength(2);
    expect(document.title).toBe("Privacy Policy — Amami");
  });
});
