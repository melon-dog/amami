import { type Operation } from "@amami/core";
import { Separator } from "@amami/components";

import { Fragment } from "react";

import { OperationRecipient } from "./OperationRecipient";
import { OperationView } from "./OperationView";

export const BatchOperationList = ({ operations }: { operations: Operation[] }) => (
  <div
    className="mbs-4 flex flex-col overflow-y-auto pe-1 max-block-[50vh]"
    data-testid="batch-operation-list"
  >
    {operations.map((operation, index) => (
      // The list is static while the sign page is open.
      <Fragment key={index}>
        <div className="flex flex-col gap-1" data-testid="batch-operation">
          <OperationView operation={operation} />
          <div className="flex items-center">
            <OperationRecipient operation={operation} />
          </div>
        </div>
        {index < operations.length - 1 && <Separator className="mbs-3 mbe-3" />}
      </Fragment>
    ))}
  </div>
);
