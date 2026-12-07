import { type OperationDestination } from "@amami/core";

export const operationColor = (destination: OperationDestination) => {
  switch (destination) {
    case "incoming":
      return "var(--color-green)";
    case "outgoing":
      return "var(--color-orange)";
    case "unrelated":
      return "white";
  }
};
