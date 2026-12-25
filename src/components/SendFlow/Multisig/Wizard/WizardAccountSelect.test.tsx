import { mockBlsSecretKeyAccount } from "@amami/core";
import { type AmamiStore, addTestAccount, makeStore } from "@amami/state";
import {
  mockBlsAddress,
  mockBlsAddressB,
  mockBlsProof,
  mockBlsProofB,
  mockBlsPublicKey,
  mockBlsPublicKeyB,
} from "@amami/tezos";

import { useState } from "react";

import { act, render, screen, userEvent, within } from "../../../../mocks/testUtils";

import { WizardAccountSelect } from "./WizardAccountSelect";

const accountA = mockBlsSecretKeyAccount("BLS One", {
  address: mockBlsAddress(),
  pk: mockBlsPublicKey,
  proof: mockBlsProof,
});
const accountB = mockBlsSecretKeyAccount("BLS Two", {
  address: mockBlsAddressB(),
  pk: mockBlsPublicKeyB,
  proof: mockBlsProofB,
});

let store: AmamiStore;

beforeEach(() => {
  store = makeStore();
  addTestAccount(store, accountA);
  addTestAccount(store, accountB);
});

const Harness = ({ onChange = vi.fn() }: { onChange?: (pkh: string) => void }) => {
  const [value, setValue] = useState(accountA.address.pkh);

  return (
    <WizardAccountSelect
      accounts={[accountA, accountB]}
      label="Your tz4 account"
      onChange={pkh => {
        onChange(pkh);
        setValue(pkh);
      }}
      testId="account-select"
      value={value}
    />
  );
};

describe("<WizardAccountSelect />", () => {
  it("renders the selected account with the default Amami account selector", () => {
    render(<Harness />, { store });

    const select = screen.getByTestId("account-select");
    expect(
      within(select).getByTestId(`account-select-trigger`)
    ).toHaveTextContent("BLS One");
    expect(within(select).getByTestId("chevron-icon")).toBeInTheDocument();
    expect(screen.queryByLabelText("account")).not.toBeInTheDocument();
  });

  it("lets the user choose another account from the menu", async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();
    render(<Harness onChange={onChange} />, { store });

    await act(() => user.click(screen.getByTestId("account-select-trigger")));
    expect(screen.getByRole("menu")).toBeInTheDocument();
    expect(screen.getAllByRole("menuitem")).toHaveLength(2);

    await act(() => user.click(screen.getByTestId(`account-option-${accountB.address.pkh}`)));

    expect(onChange).toHaveBeenCalledWith(accountB.address.pkh);
    const select = screen.getByTestId("account-select");
    expect(
      within(select).getByTestId(`account-select-trigger`)
    ).toHaveTextContent("BLS Two");
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
  });
});
