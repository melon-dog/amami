import { type ComponentProps } from "react";

import { fireEvent, render, screen } from "../testUtils";
import { Accordion } from "./accordion";

const renderAccordion = (props: ComponentProps<typeof Accordion.Root> = {}) =>
  render(
    <Accordion.Root {...props}>
      <Accordion.Item value="one">
        <Accordion.ItemTrigger>First</Accordion.ItemTrigger>
        <Accordion.ItemContent>
          <Accordion.ItemBody>First body</Accordion.ItemBody>
        </Accordion.ItemContent>
      </Accordion.Item>
      <Accordion.Item value="two">
        <Accordion.ItemTrigger>Second</Accordion.ItemTrigger>
        <Accordion.ItemContent>
          <Accordion.ItemBody>Second body</Accordion.ItemBody>
        </Accordion.ItemContent>
      </Accordion.Item>
    </Accordion.Root>
  );

describe("Accordion", () => {
  it("starts collapsed and exposes expansion through aria-expanded", () => {
    renderAccordion();

    expect(screen.getByRole("button", { name: "First" })).toHaveAttribute(
      "aria-expanded",
      "false"
    );
  });

  it("opens an item on click", () => {
    renderAccordion();

    fireEvent.click(screen.getByRole("button", { name: "First" }));

    expect(screen.getByRole("button", { name: "First" })).toHaveAttribute(
      "aria-expanded",
      "true"
    );
  });

  it("keeps only one item open by default", () => {
    renderAccordion();

    fireEvent.click(screen.getByRole("button", { name: "First" }));
    fireEvent.click(screen.getByRole("button", { name: "Second" }));

    expect(screen.getByRole("button", { name: "First" })).toHaveAttribute(
      "aria-expanded",
      "false"
    );
    expect(screen.getByRole("button", { name: "Second" })).toHaveAttribute(
      "aria-expanded",
      "true"
    );
  });

  it("allows several items open when multiple", () => {
    renderAccordion({ multiple: true });

    fireEvent.click(screen.getByRole("button", { name: "First" }));
    fireEvent.click(screen.getByRole("button", { name: "Second" }));

    expect(screen.getByRole("button", { name: "First" })).toHaveAttribute(
      "aria-expanded",
      "true"
    );
    expect(screen.getByRole("button", { name: "Second" })).toHaveAttribute(
      "aria-expanded",
      "true"
    );
  });

  it("only collapses the open item when collapsible", () => {
    const { rerender } = render(
      <Accordion.Root>
        <Accordion.Item value="one">
          <Accordion.ItemTrigger>First</Accordion.ItemTrigger>
        </Accordion.Item>
      </Accordion.Root>
    );

    fireEvent.click(screen.getByRole("button", { name: "First" }));
    fireEvent.click(screen.getByRole("button", { name: "First" }));
    expect(screen.getByRole("button", { name: "First" })).toHaveAttribute(
      "aria-expanded",
      "true"
    );

    rerender(
      <Accordion.Root collapsible>
        <Accordion.Item value="one">
          <Accordion.ItemTrigger>First</Accordion.ItemTrigger>
        </Accordion.Item>
      </Accordion.Root>
    );

    fireEvent.click(screen.getByRole("button", { name: "First" }));
    expect(screen.getByRole("button", { name: "First" })).toHaveAttribute(
      "aria-expanded",
      "false"
    );
  });

  it("reports the open values", () => {
    const onValueChange = vi.fn();
    renderAccordion({ onValueChange });

    fireEvent.click(screen.getByRole("button", { name: "First" }));

    expect(onValueChange).toHaveBeenCalledWith({ value: ["one"] });
  });

  it("respects a controlled value", () => {
    const onValueChange = vi.fn();
    renderAccordion({ onValueChange, value: "two" });

    expect(screen.getByRole("button", { name: "Second" })).toHaveAttribute(
      "aria-expanded",
      "true"
    );

    fireEvent.click(screen.getByRole("button", { name: "First" }));

    expect(onValueChange).toHaveBeenCalledWith({ value: ["one"] });
    expect(screen.getByRole("button", { name: "First" })).toHaveAttribute(
      "aria-expanded",
      "false"
    );
  });

  it("unmounts closed content when requested", () => {
    render(
      <Accordion.Root>
        <Accordion.Item value="one">
          <Accordion.ItemTrigger>First</Accordion.ItemTrigger>
          <Accordion.ItemContent unmountOnClose>
            <Accordion.ItemBody>First body</Accordion.ItemBody>
          </Accordion.ItemContent>
        </Accordion.Item>
      </Accordion.Root>
    );

    expect(screen.queryByText("First body")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "First" }));

    expect(screen.getByText("First body")).toBeInTheDocument();
  });
});
