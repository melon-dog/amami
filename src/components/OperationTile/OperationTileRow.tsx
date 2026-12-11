import { type TzktCombinedOperation } from "@amami/tzkt";

import { type ReactNode } from "react";

import { InternalPrefix } from "./InternalPrefix";
import { OperationTypeWrapper } from "./OperationTypeWrapper";
import { Timestamp } from "./Timestamp";

export const OperationTileRow = ({
  details,
  fee,
  icon,
  operation,
  operationType,
  status,
  testId,
  timestamp,
  title,
}: {
  details: ReactNode;
  fee?: ReactNode;
  icon: ReactNode;
  operation: TzktCombinedOperation;
  operationType: string;
  status: ReactNode;
  testId: string;
  timestamp: string | undefined;
  title: ReactNode;
}) => (
  <div className="flex flex-col gap-2.5 inline-full" data-testid={testId}>
    <div className="flex items-center gap-2.5 min-inline-0">
      <div className="grid shrink-0 place-items-center block-6 inline-6">{icon}</div>
      <div className="
        flex flex-1 items-center justify-between gap-3 min-inline-0
      ">
        <div className="flex items-center gap-2.5 min-inline-0">
          <InternalPrefix operation={operation} />
          <div className="min-inline-0">{title}</div>
          {fee}
        </div>
        <Timestamp timestamp={timestamp} />
      </div>
    </div>
    <div className="flex items-center justify-between gap-3 min-inline-0">
      {details}
      <div className="flex shrink-0 items-center gap-2">
        <OperationTypeWrapper>{operationType}</OperationTypeWrapper>
        {status}
      </div>
    </div>
  </div>
);
