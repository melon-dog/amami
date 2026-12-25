import type { OperationContentsAndResult, OperationResultStatusEnum } from "@taquito/rpc";
import { get } from "@amami/utils";
import { type ReactNode } from "react";

import { CheckmarkIcon, ExclamationIcon, WarningIcon } from "../../assets/icons";

export const OperationEstimationStatus = ({
  estimationResult,
}: {
  estimationResult: OperationContentsAndResult | undefined;
}) => {
  if (!estimationResult) {
    return null;
  }
  const status = get(estimationResult, "metadata.operation_result.status") as
    OperationResultStatusEnum | undefined;

  if (!status) {
    return null;
  }

  let icon: ReactNode;
  let textColor: string;
  let description: string;

  switch (status) {
    case "applied":
    case "backtracked":
      textColor = "var(--color-primary)";
      description = "Estimated";
      icon = <CheckmarkIcon className="block-3.5 inline-3.5" />;
      break;
    case "failed":
      textColor = "var(--color-danger)";
      description = "Failed";
      icon = <WarningIcon className="mx-0.75 block-3.25 inline-3" stroke="currentcolor" />;
      break;
    case "skipped":
      textColor = "var(--color-warning-light)";
      description = "Not Estimated";
      icon = <ExclamationIcon className="mx-0.75" stroke="currentcolor" />;
  }

  return (
    <div className="flex" data-testid="estimation-status" style={{ color: textColor }}>
      <div className="flex items-center justify-center">
        {icon}
        <p className="ms-1 text-xs">{description}</p>
      </div>
    </div>
  );
};
