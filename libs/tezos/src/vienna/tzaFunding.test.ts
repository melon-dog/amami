import { mockBlsPublicKey } from "../testUtils";
import { encodeKeyringStorage } from "./keyring";
import { VIENNA_ACCOUNT_OPERATION_LIMITS } from "./operations";
import {
  DEFAULT_TZA_INIT_COST_PER_BYTE,
  DEFAULT_TZA_INIT_ORIGINATION_SIZE,
  TZA_INIT_BALANCE_BUFFER_MUTEZ,
  minimumTzaInitBalanceMutez,
} from "./tzaFunding";

const keys = [
  { name: "default", publicKey: mockBlsPublicKey },
  { name: "rescue_key", publicKey: mockBlsPublicKey },
];

describe("minimumTzaInitBalanceMutez", () => {
  it("adds the Init_account fee, keyring storage and a safety margin", () => {
    const keyringBytes = encodeKeyringStorage(keys).bytes.length;

    expect(minimumTzaInitBalanceMutez({ keys })).toBe(
      Number(VIENNA_ACCOUNT_OPERATION_LIMITS.fee) +
        (keyringBytes + DEFAULT_TZA_INIT_ORIGINATION_SIZE) *
          DEFAULT_TZA_INIT_COST_PER_BYTE +
        TZA_INIT_BALANCE_BUFFER_MUTEZ
    );
  });

  it("uses the provided protocol constants", () => {
    const keyringBytes = encodeKeyringStorage(keys).bytes.length;

    expect(
      minimumTzaInitBalanceMutez({
        keys,
        costPerByte: 100,
        originationSize: 10,
        feeMutez: 1,
        bufferMutez: 2,
      })
    ).toBe(1 + (keyringBytes + 10) * 100 + 2);
  });
});
