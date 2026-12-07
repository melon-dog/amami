import { render, screen } from "@testing-library/react";

import { LandingView } from "./LandingView";

describe("LandingView", () => {
  it("shows the download call to action", () => {
    render(<LandingView />);

    expect(screen.getByRole("heading", { name: "Amami" })).toBeInTheDocument();
    expect(screen.getByText(/feature-rich, self-custodial/i)).toBeInTheDocument();

    const link = screen.getByRole("link", { name: /download amami/i });

    expect(link).toHaveAttribute(
      "href",
      "https://github.com/melon-dog/amami/releases/latest"
    );
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noreferrer noopener");
  });
});
