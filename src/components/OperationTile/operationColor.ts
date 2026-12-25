import { type OperationDestination } from "@amami/core";

export const operationColor = (destination: OperationDestination) => {
  switch (destination) {
    case "incoming":
      return "var(--color-positive)";
    case "outgoing":
      return "var(--color-negative)";
    case "unrelated":
      return "white";
  }
};
