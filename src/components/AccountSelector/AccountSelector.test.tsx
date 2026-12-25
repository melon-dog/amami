import { mockMnemonicAccount } from "@amami/core";
import { type AmamiStore, addTestAccount, makeStore } from "@amami/state";
import { Field } from "@amami/components";

import { useState } from "react";

import { AccountSelector } from "./AccountSelector";
import { act, fireEvent, render, screen, userEvent } from "../../mocks/testUtils";

const accountA = mockMnemonicAccount(0, { label: "Account A" });
const accountB = mockMnemonicAccount(1, { label: "Account B" });

let store: AmamiStore;

beforeEach(() => {
  store = makeStore();
  addTestAccount(store, accountA);
  addTestAccount(store, accountB);
});

const Harness = ({
  disabled,
  initial = accountA.address.pkh,
  onChange = vi.fn(),
}: {
  disabled?: boolean;
  initial?: string;
  onChange?: (pkh: string) => void;
}) => {
  const [value, setValue] = useState(initial);

  return (
    <Field.Root>
      <AccountSelector
        accounts={[accountA, accountB]}
        disabled={disabled}
        label="Account"
        onChange={pkh => {
          onChange(pkh);
          setValue(pkh);
        }}
        testId="account-select"
        value={value}
      />
    </Field.Root>
  );
};

describe("<AccountSelector />", () => {
  it("shows the selected account and opens the standard menu", () => {
    render(<Harness />, { store });

    const trigger = screen.getByLabelText("Account");
    expect(trigger).toHaveTextContent("Account A");
    expect(trigger).toHaveAttribute("aria-haspopup", "menu");

    fireEvent.click(trigger);

    expect(screen.getByRole("menu")).toBeInTheDocument();
    expect(screen.getByRole("menuitem", { name: "Account A" })).toHaveAttribute(
      "aria-current",
      "true"
    );
    expect(screen.getByRole("menuitem", { name: "Account B" })).toBeInTheDocument();
  });

  it("selects another account and closes the menu", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Harness onChange={onChange} />, { store });

    await act(() => user.click(screen.getByLabelText("Account")));
    await act(() => user.click(screen.getByRole("menuitem", { name: "Account B" })));

    expect(onChange).toHaveBeenCalledWith(accountB.address.pkh);
    expect(screen.getByLabelText("Account")).toHaveTextContent("Account B");
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
  });

  it("supports keyboard navigation and selection", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Harness onChange={onChange} />, { store });

    const trigger = screen.getByLabelText("Account");
    await act(() => user.click(trigger));

    expect(screen.getByRole("menuitem", { name: "Account A" })).toHaveFocus();
    await act(() => user.keyboard("{ArrowDown}"));
    expect(screen.getByRole("menuitem", { name: "Account B" })).toHaveFocus();
    await act(() => user.keyboard("{Enter}"));

    expect(onChange).toHaveBeenCalledWith(accountB.address.pkh);
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
  });

  it("shows the placeholder when no account is selected", () => {
    render(<Harness initial="" />, { store });

    expect(screen.getByLabelText("Account")).toHaveTextContent("Select an account");
  });

  it("does not open while disabled", () => {
    render(<Harness disabled />, { store });

    const trigger = screen.getByLabelText("Account");
    expect(trigger).toBeDisabled();
    fireEvent.click(trigger);
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
  });
});
