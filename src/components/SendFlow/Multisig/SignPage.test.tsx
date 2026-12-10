import {
  makeAccountOperations,
  makeMultisigApproveOrExecuteOperation,
  mockImplicitAccount,
  mockMultisigAccount,
} from "@amami/core";
import { multisigPendingOpsFixtures } from "@amami/multisig";
import { executeParams } from "@amami/test-utils";
import { TEZ } from "@amami/tezos";
import { waitFor } from "@testing-library/react";

import { SignPage } from "./SignPage";
import { render, screen } from "../../../mocks/testUtils";

const fixture = () => {
  const account = mockImplicitAccount(0);
  const multisig = mockMultisigAccount(1);
  const operation = {
    ...makeAccountOperations(account, account, [
      makeMultisigApproveOrExecuteOperation(multisig.address, "execute", "3"),
    ]),
    estimates: [
      executeParams({
        fee: 1234567,
      }),
    ],
  };
  return (
    <SignPage
      actionType="approve"
      multisig={multisig}
      operation={operation}
      operationId="3"
      rawActions={multisigPendingOpsFixtures[0].rawActions}
      signer={account}
      transactionCount={1}
    />
  );
};

describe("<SignPage />", () => {
  describe("fee", () => {
    it("displays the fee in tez", async () => {
      render(fixture());

      await waitFor(() => expect(screen.getByTestId("fee")).toHaveTextContent(`1.234567 ${TEZ}`));
    });
  });

  describe("number of transactions", () => {
    it("displays the correct number of transactions", async () => {
      render(fixture());

      await waitFor(() => expect(screen.getByTestId("transaction-length")).toHaveTextContent("1"));
    });
  });

  describe("multisig details", () => {
    it("shows the multisig, action, operation id, signer and network", async () => {
      render(fixture());

      expect(await screen.findByText("Multisig")).toBeInTheDocument();
      expect(screen.getByTestId("action")).toHaveTextContent("Approve");
      expect(screen.getByTestId("operation-id")).toHaveTextContent("3");
      expect(screen.getByText("Signer")).toBeInTheDocument();
      expect(screen.getByTestId("network")).toHaveTextContent("Mainnet");
    });

    it("shows the decoded proposed operation", async () => {
      render(fixture());

      expect(await screen.findByText("Send to:")).toBeInTheDocument();
    });
  });
});
