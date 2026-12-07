import { render, screen } from "@testing-library/react";

import { LandingView } from "./LandingView";

describe("LandingView", () => {
  it("shows the download call to action, wallet preview, features and legal links", () => {
    render(<LandingView />);

    expect(screen.getByRole("heading", { level: 1, name: "Amami" })).toBeInTheDocument();
    expect(screen.getByText(/feature-rich, self-custodial/i)).toBeInTheDocument();

    const link = screen.getByRole("link", { name: /download amami/i });

    expect(link).toHaveAttribute(
      "href",
      "https://github.com/melon-dog/amami/releases/latest"
    );
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noreferrer noopener");

    expect(screen.getByTestId("wallet-preview")).toBeInTheDocument();
    expect(screen.getByText("Main Account")).toBeInTheDocument();
    expect(screen.getByText("Amami Ledger")).toBeInTheDocument();
    expect(screen.getByText("Team Multisig")).toBeInTheDocument();

    expect(screen.getByRole("heading", { name: "HD & Hardware Accounts" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Multi-signature Contracts" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Batch Operations & CSV" })).toBeInTheDocument();

    expect(screen.getByRole("link", { name: "Terms of Service" })).toHaveAttribute("href", "/tos");
    expect(screen.getByRole("link", { name: "Privacy Policy" })).toHaveAttribute(
      "href",
      "/privacypolicy"
    );
  });
});
