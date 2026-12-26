import { fireEvent, render, screen, within } from "@testing-library/react";

import { RELEASE_URLS } from "./latestReleaseTestUtils";
import { LandingView } from "./LandingView";

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("LandingView", () => {
  it("shows the download call to action, platform buttons, preview, features and legal links", () => {
    render(<LandingView />);

    expect(
      screen.getByRole("heading", { level: 1, name: "A Powerful Tezos wallet" })
    ).toBeInTheDocument();
    expect(screen.getByText("Self-custodial Tezos wallet for the desktop")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Browse all packages" })).toHaveAttribute(
      "href",
      "/downloads"
    );

    expect(screen.getByRole("link", { name: "Amami" })).toHaveAttribute("href", "/");
    expect(screen.getByRole("link", { name: "Download" })).toHaveAttribute("href", "/downloads");
    expect(screen.getByRole("link", { name: /^download amami$/i })).toHaveAttribute(
      "href",
      "#download"
    );

    expect(screen.getByRole("link", { name: /download for windows/i })).toHaveAttribute(
      "href",
      RELEASE_URLS.windows
    );
    expect(screen.getByRole("link", { name: /download for macos/i })).toHaveAttribute(
      "href",
      RELEASE_URLS.macosArm64
    );
    expect(screen.getByRole("link", { name: /download for linux/i })).toHaveAttribute(
      "href",
      RELEASE_URLS.linuxDeb
    );

    expect(screen.queryByRole("link", { name: /source on github/i })).not.toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: "GitHub" })).toHaveLength(1);
    expect(screen.getByRole("link", { name: "GitHub" })).toHaveAttribute(
      "href",
      "https://github.com/melon-dog/amami"
    );

    expect(screen.getByTestId("wallet-preview")).toBeInTheDocument();
    expect(screen.getByText("Main Account")).toBeInTheDocument();
    expect(screen.getByText("Amami Ledger")).toBeInTheDocument();
    expect(screen.getByText("Team Multisig")).toBeInTheDocument();

    expect(screen.getByRole("heading", { name: "HD & Hardware Accounts" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Multi-signature Contracts" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Batch Operations & CSV" })).toBeInTheDocument();

    const featureCard = screen
      .getByRole("heading", { name: "HD & Hardware Accounts" })
      .closest("article");

    expect(featureCard).toHaveClass("rounded-xl", "bg-surface/60");
    expect(featureCard).not.toHaveClass("border");
    expect(featureCard?.querySelector(".rounded-full")).toBeNull();

    expect(screen.getByRole("contentinfo")).not.toHaveTextContent("Guides");

    expect(screen.getByRole("link", { name: "Terms of Service" })).toHaveAttribute("href", "/tos");
    expect(screen.getByRole("link", { name: "Privacy Policy" })).toHaveAttribute(
      "href",
      "/privacypolicy"
    );
  });

  it("exposes the guides from the header menu", () => {
    render(<LandingView />);

    fireEvent.click(screen.getByRole("button", { name: "Guides" }));

    expect(
      within(screen.getByRole("dialog")).getByRole("link", { name: "Signing curves" })
    ).toHaveAttribute("href", "/curve");
  });
});
