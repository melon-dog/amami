import { HelpView } from "./HelpView";
import { render, screen } from "../../mocks/testUtils";

describe("<HelpView />", () => {
  test("renders cards", () => {
    render(<HelpView />);

    const results = screen.getAllByTestId("help-card");
    expect(results).toHaveLength(2);
  });

  test("links support to GitHub issues and community to Discord", () => {
    render(<HelpView />);

    expect(screen.getByRole("link", { name: /Report an Issue/ })).toHaveAttribute(
      "href",
      "https://github.com/melon-dog/amami/issues"
    );
    expect(screen.getByRole("link", { name: /Get in touch with the Community/ })).toHaveAttribute(
      "href",
      "https://discord.gg/FUQtJzRcNR"
    );
  });

  test("links to the legal pages", () => {
    render(<HelpView />);

    expect(screen.getByRole("link", { name: /Read Terms of Service/ })).toHaveAttribute(
      "href",
      "https://amami.jtez.xyz/tos"
    );
    expect(screen.getByRole("link", { name: /Read Privacy Policy/ })).toHaveAttribute(
      "href",
      "https://amami.jtez.xyz/privacypolicy"
    );
  });

  test("does not render the removed Browse Articles link", () => {
    render(<HelpView />);

    expect(screen.queryByText("Browse Articles")).not.toBeInTheDocument();
  });
});
