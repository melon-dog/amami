import { type PropsWithChildren, useContext } from "react";

import { OperationTileContext } from "./OperationTileContext";

// It hides the operation type in the drawer to save space
export const OperationTypeWrapper = ({ children }: PropsWithChildren) => {
  const tileContext = useContext(OperationTileContext);

  if (tileContext.mode === "drawer") {
    return null;
  }

  return (
    <p className="me-1 text-sm text-gray-300" data-testid="operation-type">
      {children}
    </p>
  );
};
