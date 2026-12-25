import { render, screen } from "@testing-library/react";

import { ButtonLink } from "./button";

describe("ButtonLink", () => {
  it("renders an anchor with the button styles and link props", () => {
    render(
      <ButtonLink href="https://example.com" target="_blank">
        Download
      </ButtonLink>
    );

    const link = screen.getByRole("link", { name: "Download" });

    expect(link).toHaveAttribute("href", "https://example.com");
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveClass("bg-primary/12", "rounded-md");
  });
});
