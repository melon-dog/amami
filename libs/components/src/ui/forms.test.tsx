import { fireEvent, render, screen } from "../testUtils";
import { Checkbox, Field, Input, InputGroup, RadioGroup, Switch, Textarea } from "./forms";

describe("Field", () => {
  it("wires the label, invalid state and error description", () => {
    render(
      <Field.Root invalid>
        <Field.Label>Name</Field.Label>
        <Input />
        <Field.ErrorText>Name is required</Field.ErrorText>
      </Field.Root>
    );

    const input = screen.getByRole("textbox", { name: "Name" });
    const error = screen.getByRole("alert");

    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toHaveAttribute("aria-describedby", error.id);
  });

  it("does not mark valid inputs as invalid", () => {
    render(
      <Field.Root>
        <Field.Label>Name</Field.Label>
        <Input />
      </Field.Root>
    );

    const input = screen.getByRole("textbox", { name: "Name" });

    expect(input).not.toHaveAttribute("aria-invalid");
    expect(input).not.toHaveAttribute("aria-describedby");
  });

  it("shares the invalid state with textareas", () => {
    render(
      <Field.Root invalid>
        <Field.Label>Notes</Field.Label>
        <Textarea />
        <Field.ErrorText>Notes are required</Field.ErrorText>
      </Field.Root>
    );

    const textarea = screen.getByRole("textbox", { name: "Notes" });

    expect(textarea).toHaveAttribute("aria-invalid", "true");
    expect(textarea).toHaveAttribute(
      "aria-describedby",
      screen.getByRole("alert").id
    );
  });
});

describe("InputGroup", () => {
  it("renders the start and end elements around the input", () => {
    render(
      <InputGroup endElement={<span>TEZ</span>} startElement={<span>tz1</span>}>
        <Input aria-label="Amount" />
      </InputGroup>
    );

    expect(screen.getByText("tz1")).toBeInTheDocument();
    expect(screen.getByText("TEZ")).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "Amount" })).toBeInTheDocument();
  });
});

describe("Checkbox", () => {
  it("toggles through its label", () => {
    render(
      <Checkbox.Root>
        <Checkbox.Control>
          <Checkbox.Indicator />
        </Checkbox.Control>
        <Checkbox.Label>Accept</Checkbox.Label>
      </Checkbox.Root>
    );

    const checkbox = screen.getByRole("checkbox", { name: "Accept" });

    expect(checkbox).not.toBeChecked();

    fireEvent.click(screen.getByText("Accept"));

    expect(checkbox).toBeChecked();
  });

  it("reports checked changes", () => {
    const onCheckedChange = vi.fn();
    render(
      <Checkbox.Root onCheckedChange={onCheckedChange}>
        <Checkbox.Control />
        <Checkbox.Label>Accept</Checkbox.Label>
      </Checkbox.Root>
    );

    fireEvent.click(screen.getByRole("checkbox", { name: "Accept" }));

    expect(onCheckedChange).toHaveBeenCalledWith({ checked: true });
  });
});

describe("Switch", () => {
  it("toggles aria-checked and reports the change", () => {
    const onCheckedChange = vi.fn();
    render(
      <Switch.Root onCheckedChange={onCheckedChange}>
        <Switch.Control>
          <Switch.Thumb />
        </Switch.Control>
      </Switch.Root>
    );

    const control = screen.getByRole("switch");

    expect(control).toHaveAttribute("aria-checked", "false");

    fireEvent.click(control);

    expect(control).toHaveAttribute("aria-checked", "true");
    expect(onCheckedChange).toHaveBeenCalledWith({ checked: true });
  });

  it("respects a controlled checked value", () => {
    const onCheckedChange = vi.fn();
    render(
      <Switch.Root checked={false} onCheckedChange={onCheckedChange}>
        <Switch.Control />
      </Switch.Root>
    );

    fireEvent.click(screen.getByRole("switch"));

    expect(onCheckedChange).toHaveBeenCalledWith({ checked: true });
    expect(screen.getByRole("switch")).toHaveAttribute("aria-checked", "false");
  });
});

describe("RadioGroup", () => {
  it("reports the selected value and marks the controlled item", () => {
    const onValueChange = vi.fn();
    render(
      <RadioGroup.Root name="choice" onValueChange={onValueChange} value="b">
        <RadioGroup.Item value="a">
          <RadioGroup.ItemIndicator />
          <RadioGroup.ItemText>Option A</RadioGroup.ItemText>
        </RadioGroup.Item>
        <RadioGroup.Item value="b">
          <RadioGroup.ItemIndicator />
          <RadioGroup.ItemText>Option B</RadioGroup.ItemText>
        </RadioGroup.Item>
      </RadioGroup.Root>
    );

    expect(screen.getByRole("radiogroup")).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "Option B" })).toBeChecked();

    fireEvent.click(screen.getByRole("radio", { name: "Option A" }));

    expect(onValueChange).toHaveBeenCalledWith({ value: "a" });
  });

  it("disables every item when the group is disabled", () => {
    render(
      <RadioGroup.Root disabled>
        <RadioGroup.Item value="a">
          <RadioGroup.ItemText>Option A</RadioGroup.ItemText>
        </RadioGroup.Item>
      </RadioGroup.Root>
    );

    expect(screen.getByRole("radio", { name: "Option A" })).toBeDisabled();
  });
});
