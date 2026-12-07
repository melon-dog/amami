import { type RawPkh } from "@amami/tezos";
import { type TzktCombinedOperation } from "@amami/tzkt";
import { Separator } from "@amami/components";

import { ViewAllLink } from "./ViewAllLink";
import { NoOperations } from "../../NoItems";
import { OperationTile } from "../../OperationTile";

const MAX_OPERATIONS_SIZE = 20;

/**
 * List of {@link OperationTile} to be displayed in the account drawer.
 *
 * Contains operations related to the account.
 * The total number of displayed operations is limited to {@link MAX_OPERATIONS_SIZE}.
 *
 * @param owner - Address of the account for which the drawer was opened.
 * @param operations - List of owner's operations.
 */
export const OperationListDisplay = ({
  owner,
  operations,
}: {
  owner: RawPkh;
  operations: TzktCombinedOperation[];
}) => {
  if (operations.length === 0) {
    return <NoOperations size="md" />;
  }

  const chunk = operations.slice(0, MAX_OPERATIONS_SIZE);

  return (
    <>
      {chunk.map((operation, i) => (
        <div className="block-22.5" key={operation.id}>
          <OperationTile operation={operation} />
          {i < chunk.length - 1 && <Separator className="my-5" />}
        </div>
      ))}
      {operations.length > MAX_OPERATIONS_SIZE && <ViewAllLink owner={owner} to="/operations" />}
    </>
  );
};
