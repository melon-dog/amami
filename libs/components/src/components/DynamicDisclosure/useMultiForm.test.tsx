import { Button, Dialog, Field, Input } from "../../ui";

import { useDynamicModalContext } from "./DynamicDisclosure";
import { useMultiForm } from "./useMultiForm";
import { act, fireEvent, renderHook, screen, userEvent, waitFor } from "../../testUtils";

const Page3 = () => {
  const { goBack, allFormValues } = useDynamicModalContext();

  return (
    <Dialog.Positioner>
      <Dialog.Content>
        <Dialog.Header>
          <Button onClick={goBack}>Go back</Button>
        </Dialog.Header>
        <Dialog.Body>
          <div data-testid="all-form-values">{JSON.stringify(allFormValues)}</div>
        </Dialog.Body>
      </Dialog.Content>
    </Dialog.Positioner>
  );
};

const Page2 = () => {
  const { goBack, openWith } = useDynamicModalContext();
  const form = useMultiForm<{ param2: string; param3: string }>({
    mode: "onBlur",
  });

  return (
    <Dialog.Positioner>
      <Dialog.Content>
        <Dialog.Header>
          <Button onClick={goBack}>Go back</Button>
        </Dialog.Header>
        <Dialog.Body>
          <form data-testid="form2" onSubmit={form.handleSubmit(() => openWith(<Page3 />))}>
            <Field.Root>
              <Field.Label>param 2</Field.Label>
              <Input {...form.register("param2")} />
            </Field.Root>
            <Field.Root>
              <Field.Label>param 3</Field.Label>
              <Input {...form.register("param3")} />
            </Field.Root>
            <Button type="submit">Continue</Button>
          </form>
        </Dialog.Body>
      </Dialog.Content>
    </Dialog.Positioner>
  );
};

const Page1 = () => {
  const { openWith } = useDynamicModalContext();
  const form = useMultiForm<{ param1: string; param2: string }>({
    mode: "onBlur",
  });
  return (
    <Dialog.Positioner>
      <Dialog.Content>
        <Dialog.Body>
          <form data-testid="form1" onSubmit={form.handleSubmit(() => openWith(<Page2 />))}>
            <Field.Root>
              <Field.Label>param 1</Field.Label>
              <Input {...form.register("param1")} />
            </Field.Root>
            <Field.Root>
              <Field.Label>param 2</Field.Label>
              <Input {...form.register("param2")} />
            </Field.Root>
            <Button type="submit">Continue</Button>
          </form>
        </Dialog.Body>
      </Dialog.Content>
    </Dialog.Positioner>
  );
};

describe("useMultiForm", () => {
  test("allFormValues", async () => {
    const user = userEvent.setup();
    const {
      result: {
        current: { openWith },
      },
    } = renderHook(() => useDynamicModalContext());

    await act(() => openWith(<Page1 />));
    await waitFor(() => expect(screen.getByTestId("form1")).toBeVisible());

    fireEvent.change(screen.getByLabelText("param 1"), { target: { value: "value 1" } });
    fireEvent.blur(screen.getByLabelText("param 1"));
    fireEvent.change(screen.getByLabelText("param 2"), { target: { value: "value 2" } });
    fireEvent.blur(screen.getByLabelText("param 2"));
    await act(() => user.click(screen.getByRole("button", { name: "Continue" })));
    await waitFor(() => expect(screen.getByTestId("form2")).toBeVisible());

    fireEvent.change(screen.getByLabelText("param 2"), {
      target: { value: "value 2 overwritten" },
    });
    fireEvent.blur(screen.getByLabelText("param 2"));
    fireEvent.change(screen.getByLabelText("param 3"), { target: { value: "value 3" } });
    fireEvent.blur(screen.getByLabelText("param 3"));
    await act(() => user.click(screen.getByRole("button", { name: "Continue" })));

    const json = JSON.parse(screen.getByTestId("all-form-values").textContent!);

    expect(json).toEqual({
      param1: "value 1",
      param2: "value 2 overwritten",
      param3: "value 3",
    });
  });

  it("goes back and re-fills the forms", async () => {
    const user = userEvent.setup();
    const {
      result: {
        current: { openWith },
      },
    } = renderHook(() => useDynamicModalContext());

    await act(() => openWith(<Page1 />));
    await waitFor(() => expect(screen.getByTestId("form1")).toBeVisible());

    fireEvent.change(screen.getByLabelText("param 1"), { target: { value: "value 1" } });
    fireEvent.blur(screen.getByLabelText("param 1"));
    fireEvent.change(screen.getByLabelText("param 2"), { target: { value: "value 2" } });
    fireEvent.blur(screen.getByLabelText("param 2"));
    await act(() => user.click(screen.getByRole("button", { name: "Continue" })));
    await waitFor(() => expect(screen.getByTestId("form2")).toBeVisible());

    fireEvent.change(screen.getByLabelText("param 2"), {
      target: { value: "value 2 overwritten" },
    });
    fireEvent.blur(screen.getByLabelText("param 2"));
    fireEvent.change(screen.getByLabelText("param 3"), { target: { value: "value 3" } });
    fireEvent.blur(screen.getByLabelText("param 3"));
    await act(() => user.click(screen.getByRole("button", { name: "Continue" })));

    await waitFor(() => expect(screen.getByTestId("all-form-values")).toBeVisible());
    await act(() => user.click(screen.getByRole("button", { name: "Go back" })));
    await waitFor(() => expect(screen.getByTestId("form2")).toBeVisible());

    expect(screen.getByLabelText("param 2")).toHaveValue("value 2 overwritten");
    expect(screen.getByLabelText("param 3")).toHaveValue("value 3");

    await act(() => user.click(screen.getByRole("button", { name: "Go back" })));
    await waitFor(() => expect(screen.getByTestId("form1")).toBeVisible());

    expect(screen.getByLabelText("param 1")).toHaveValue("value 1");
    expect(screen.getByLabelText("param 2")).toHaveValue("value 2");
  });

  it("can go back and change the form values", async () => {
    const user = userEvent.setup();
    const {
      result: {
        current: { openWith },
      },
    } = renderHook(() => useDynamicModalContext());

    await act(() => openWith(<Page1 />));
    await waitFor(() => expect(screen.getByTestId("form1")).toBeVisible());

    fireEvent.change(screen.getByLabelText("param 1"), { target: { value: "value 1" } });
    fireEvent.blur(screen.getByLabelText("param 1"));
    fireEvent.change(screen.getByLabelText("param 2"), { target: { value: "value 2" } });
    fireEvent.blur(screen.getByLabelText("param 2"));
    await act(() => user.click(screen.getByRole("button", { name: "Continue" })));
    await waitFor(() => expect(screen.getByTestId("form2")).toBeVisible());

    fireEvent.change(screen.getByLabelText("param 2"), {
      target: { value: "value 2 overwritten" },
    });
    fireEvent.blur(screen.getByLabelText("param 2"));
    fireEvent.change(screen.getByLabelText("param 3"), { target: { value: "value 3" } });
    fireEvent.blur(screen.getByLabelText("param 3"));
    await act(() => user.click(screen.getByRole("button", { name: "Continue" })));

    await waitFor(() => expect(screen.getByTestId("all-form-values")).toBeVisible());
    await act(() => user.click(screen.getByRole("button", { name: "Go back" })));
    await waitFor(() => expect(screen.getByTestId("form2")).toBeVisible());

    await act(() => user.clear(screen.getByLabelText("param 3")));
    fireEvent.change(screen.getByLabelText("param 3"), { target: { value: "value 3 new" } });
    fireEvent.blur(screen.getByLabelText("param 3"));
    await act(() => user.click(screen.getByRole("button", { name: "Continue" })));

    await waitFor(() => expect(screen.getByTestId("all-form-values")).toBeVisible());
    const json = JSON.parse(screen.getByTestId("all-form-values").textContent!);
    expect(json).toEqual({
      param1: "value 1",
      param2: "value 2 overwritten",
      param3: "value 3 new",
    });
  });
});
