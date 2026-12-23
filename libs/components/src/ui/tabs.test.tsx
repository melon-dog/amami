import { type ComponentProps } from "react";

import { fireEvent, render, screen } from "../testUtils";
import { Tabs, useTabsValue } from "./tabs";

const renderTabs = (props: ComponentProps<typeof Tabs.Root> = {}) =>
  render(
    <Tabs.Root defaultValue="first" {...props}>
      <Tabs.List>
        <Tabs.Trigger value="first">First</Tabs.Trigger>
        <Tabs.Trigger value="second">Second</Tabs.Trigger>
      </Tabs.List>
      <Tabs.ContentGroup>
        <Tabs.Content value="first">First content</Tabs.Content>
        <Tabs.Content value="second">Second content</Tabs.Content>
      </Tabs.ContentGroup>
    </Tabs.Root>
  );

describe("Tabs", () => {
  it("renders a tablist with the default tab selected", () => {
    renderTabs();

    expect(screen.getByRole("tablist")).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "First" })).toHaveAttribute(
      "aria-selected",
      "true"
    );
    expect(screen.getByRole("tab", { name: "Second" })).toHaveAttribute(
      "aria-selected",
      "false"
    );
  });

  it("shows only the selected panel", () => {
    renderTabs();

    expect(screen.getByText("First content")).toBeVisible();
    expect(screen.getByText("Second content")).not.toBeVisible();
  });

  it("switches tabs on click and reports the value", () => {
    const onValueChange = vi.fn();
    renderTabs({ onValueChange });

    fireEvent.click(screen.getByRole("tab", { name: "Second" }));

    expect(onValueChange).toHaveBeenCalledWith({ value: "second" });
    expect(screen.getByRole("tab", { name: "Second" })).toHaveAttribute(
      "aria-selected",
      "true"
    );
    expect(screen.getByText("Second content")).toBeVisible();
  });

  it("respects a controlled value", () => {
    const onValueChange = vi.fn();
    renderTabs({ onValueChange, value: "second" });

    fireEvent.click(screen.getByRole("tab", { name: "First" }));

    expect(onValueChange).toHaveBeenCalledWith({ value: "first" });
    expect(screen.getByRole("tab", { name: "Second" })).toHaveAttribute(
      "aria-selected",
      "true"
    );
  });

  it("exposes the current value through useTabsValue", () => {
    const ValueProbe = () => <span data-testid="value">{useTabsValue()}</span>;

    render(
      <Tabs.Root defaultValue="probe">
        <ValueProbe />
      </Tabs.Root>
    );

    expect(screen.getByTestId("value")).toHaveTextContent("probe");
  });
});
