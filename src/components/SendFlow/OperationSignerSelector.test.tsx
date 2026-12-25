import {
  type MultisigAccount,
  mockImplicitAccount,
  mockMnemonicAccount,
  mockMultisigAccount,
} from "@amami/core";
import { type AmamiStore, addTestAccount, makeStore, multisigsActions } from "@amami/state";
import { type RawPkh, mockImplicitAddress } from "@amami/tezos";
import { FormProvider, useForm } from "react-hook-form";

import { OperationSignerSelector } from "./OperationSignerSelector";
import { act, render, renderHook, screen, userEvent } from "../../mocks/testUtils";

let store: AmamiStore;

beforeEach(() => {
  store = makeStore();
});

describe("OperationSignerSelector", () => {
  it("is hidden for implicit operations", () => {
    render(
      <OperationSignerSelector
        isLoading={false}
        operationType="implicit"
        reEstimate={vi.fn()}
        sender={mockImplicitAccount(0)}
      />,
      { store }
    );
    expect(screen.queryByTestId("signer-selector")).not.toBeInTheDocument();
  });

  describe("proposal operations", () => {
    it("allows only owned multisig signers to be chosen", async () => {
      const user = userEvent.setup();
      const [account0, account1] = [mockMnemonicAccount(0), mockMnemonicAccount(1)];
      [account0, account1].forEach(account => addTestAccount(store, account));
      const multisigAccount: MultisigAccount = {
        ...mockMultisigAccount(0),
        signers: [
          mockImplicitAccount(0).address,
          mockImplicitAccount(1).address,
          mockImplicitAccount(2).address,
        ],
      };
      store.dispatch(
        multisigsActions.setMultisigs({ multisigs: [multisigAccount], reservedLabels: [] })
      );

      const { result } = renderHook(
        () =>
          useForm<{ signer: RawPkh }>({
            // it's assumed that we don't preselect an invalid signer
            defaultValues: { signer: mockImplicitAddress(0).pkh },
          }),
        { store }
      );

      const reEstimateSpy = vi.fn();

      render(
        <FormProvider {...result.current}>
          <OperationSignerSelector
            isLoading={false}
            operationType="proposal"
            reEstimate={reEstimateSpy}
            sender={multisigAccount}
          />
        </FormProvider>,
        { store }
      );

      expect(screen.getByTestId("signer-selector")).toBeInTheDocument();
      expect(screen.queryByLabelText("signer")).not.toBeInTheDocument();
      expect(screen.getByTestId("account-selector-input-signer")).toHaveValue(
        mockImplicitAddress(0).pkh
      );

      const trigger = screen.getByLabelText("Select Proposer");
      expect(trigger).toHaveTextContent(account0.label);

      await act(() => user.click(trigger));
      expect(screen.queryByTestId(`account-option-${mockImplicitAddress(2).pkh}`)).not.toBeInTheDocument();
      await act(() => user.click(screen.getByTestId(`account-option-${account1.address.pkh}`)));

      expect(reEstimateSpy).toHaveBeenCalledWith(account1.address.pkh);
      expect(trigger).toHaveTextContent(account1.label);
    });
  });
});
