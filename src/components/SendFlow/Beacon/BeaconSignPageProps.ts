import { type OperationRequestOutput } from "@tezos-x/octez.connect-wallet";
import { type EstimatedAccountOperations } from "@amami/core";

export type BeaconSignPageProps = {
  operation: EstimatedAccountOperations;
  message: OperationRequestOutput;
};
