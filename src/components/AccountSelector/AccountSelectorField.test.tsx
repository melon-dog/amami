import { mockMnemonicAccount } from "@amami/core";
import { type AmamiStore, addTestAccount, makeStore } from "@amami/state";
import { Field } from "@amami/components";

import { FormProvider, useForm } from "react-hook-form";

import { AccountSelectorField } from "./AccountSelectorField";
import { fireEvent, render, screen, userEvent, waitFor } from "../../mocks/testUtils";

const accountA = mockMnemonicAccount(0, { label: "Account A" });
const accountB = mockMnemonicAccount(1, { label: "Account B" });

let store: AmamiStore;

beforeEach(() => {
  store = makeStore();
  addTestAccount(store, accountA);
  addTestAccount(store, accountB);
});

const Form = ({ onValue = vi.fn() }: { onValue?: (value: string) => void }) => {
  const form = useForm<{ sender: string }>({
    defaultValues: { sender: "" },
    mode: "onTouched",
  });

  return (
    <FormProvider {...form}>
      <Field.Root invalid={!!form.formState.errors.sender}>
        <AccountSelectorField
          accounts={[accountA, accountB]}
          inputName="sender"
          label="From"
        />
        {form.formState.errors.sender && (
          <Field.ErrorText>{form.formState.errors.sender.message}</Field.ErrorText>
        )}
      </Field.Root>
      <button
        onClick={form.handleSubmit(values => onValue(values.sender))}
        type="button"
      >
        Submit
      </button>
    </FormProvider>
  );
};

describe("<AccountSelectorField />", () => {
  it("validates on blur and shows the standard required message", async () => {
    render(<Form />, { store });

    const trigger = screen.getByLabelText("From");
    fireEvent.blur(trigger);

    expect(await screen.findByRole("alert")).toHaveTextContent("Select an account");
    expect(trigger).toHaveAttribute("data-invalid", "");
    expect(trigger).toHaveAccessibleDescription("Select an account");
  });

  it("writes the selected account to the form", async () => {
    const user = userEvent.setup();
    const onValue = vi.fn();
    render(<Form onValue={onValue} />, { store });

    await user.click(screen.getByLabelText("From"));
    await user.click(screen.getByRole("menuitem", { name: "Account B" }));

    expect(screen.getByTestId("account-selector-input-sender")).toHaveValue(
      accountB.address.pkh
    );

    await user.click(screen.getByRole("button", { name: "Submit" }));
    await waitFor(() => expect(onValue).toHaveBeenCalledWith(accountB.address.pkh));
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
});
