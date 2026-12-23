import { Field, Input } from "@amami/components";

import { render, screen } from "../mocks/testUtils";
import { FormErrorMessage } from "./FormErrorMessage";

describe("<FormErrorMessage />", () => {
  it("is announced as an alert", () => {
    render(<FormErrorMessage>Something went wrong</FormErrorMessage>);

    expect(screen.getByRole("alert")).toHaveTextContent("Something went wrong");
  });

  it("links the error to the control inside a Field", () => {
    render(
      <Field.Root invalid>
        <Field.Label>Name</Field.Label>
        <Input />
        <FormErrorMessage>Name is required</FormErrorMessage>
      </Field.Root>
    );

    const input = screen.getByRole("textbox", { name: "Name" });
    const error = screen.getByRole("alert");

    expect(error).toHaveAttribute("id", input.getAttribute("aria-describedby"));
    expect(input).toHaveAttribute("aria-invalid", "true");
  });
});
