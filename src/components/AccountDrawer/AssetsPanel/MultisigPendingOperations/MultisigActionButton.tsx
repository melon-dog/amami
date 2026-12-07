import { Button } from "@amami/components";

import { CheckmarkIcon, HourglassIcon } from "../../../../assets/icons";

export type MultisigSignerState =
  "awaitingApprovalByExternalSigner" | "approved" | "executable" | "approvable";

export const MultisigActionButton = ({
  approveOrExecute,
  isLoading,
  signerState,
}: {
  signerState: MultisigSignerState;
  approveOrExecute: () => void;
  isLoading: boolean;
}) => {
  switch (signerState) {
    case "awaitingApprovalByExternalSigner": {
      return (
        <div className="flex items-center self-end" data-testid="multisig-signer-awaiting-approval">
          <p className="me-1 text-gray-300">Awaiting Approval</p>
          <HourglassIcon className="mbs-0.5" />
        </div>
      );
    }
    case "approved": {
      return (
        <div className="mbe-2 flex items-center self-end" data-testid="multisig-signer-approved">
          <p className="me-1 text-gray-300">Approved</p>
          <CheckmarkIcon className="mbs-0.5" />
        </div>
      );
    }
    case "executable": {
      return (
        <Button data-testid="multisig-signer-button" loading={isLoading} onClick={approveOrExecute}>
          Execute
        </Button>
      );
    }

    case "approvable": {
      return (
        <Button data-testid="multisig-signer-button" loading={isLoading} onClick={approveOrExecute}>
          Approve
        </Button>
      );
    }
  }
};
