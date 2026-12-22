import { ML_DSA_44_PUBLIC_KEY_BYTES } from "@amami/pq-crypto";
import {
  VIENNA_ACCOUNT_OPERATION_LIMITS,
  VIENNA_REVEAL_OPERATION_LIMITS,
  encodeKeyringStorage,
  mockBlsPublicKey,
} from "@amami/tezos";

import {
  DEFAULT_UPGRADE_COST_PER_BYTE,
  UPGRADE_BALANCE_BUFFER_MUTEZ,
  minimumUpgradeBalanceMutez,
} from "./upgradeFunding";

const pk = mockBlsPublicKey;

describe("minimumUpgradeBalanceMutez", () => {
  it("adds the operation fee, keyring storage and a safety margin", () => {
    const keyringBytes = encodeKeyringStorage([
      { name: "default", publicKey: pk },
      { name: "rescue_key", publicKey: pk },
    ]).bytes.length;

    expect(
      minimumUpgradeBalanceMutez({
        account: { pk },
        rescuePublicKey: pk,
        needsReveal: false,
      })
    ).toBe(
      2 * Number(VIENNA_ACCOUNT_OPERATION_LIMITS.fee) +
        keyringBytes * DEFAULT_UPGRADE_COST_PER_BYTE +
        ML_DSA_44_PUBLIC_KEY_BYTES * DEFAULT_UPGRADE_COST_PER_BYTE +
        UPGRADE_BALANCE_BUFFER_MUTEZ
    );
  });

  it("adds the Reveal fee when the account is not revealed", () => {
    const base = minimumUpgradeBalanceMutez({
      account: { pk },
      rescuePublicKey: pk,
      needsReveal: false,
    });

    expect(
      minimumUpgradeBalanceMutez({
        account: { pk },
        rescuePublicKey: pk,
        needsReveal: true,
      })
    ).toBe(base + Number(VIENNA_REVEAL_OPERATION_LIMITS.fee));
  });

  it("uses the provided protocol constants", () => {
    const keyringBytes = encodeKeyringStorage([
      { name: "default", publicKey: pk },
      { name: "rescue_key", publicKey: pk },
    ]).bytes.length;

    expect(
      minimumUpgradeBalanceMutez({
        account: { pk },
        rescuePublicKey: pk,
        needsReveal: false,
        costPerByte: 100,
        bufferMutez: 0,
      })
    ).toBe(
      2 * Number(VIENNA_ACCOUNT_OPERATION_LIMITS.fee) +
        keyringBytes * 100 +
        ML_DSA_44_PUBLIC_KEY_BYTES * 100
    );
  });

  it("only charges the rotation when the account is already stateful", () => {
    expect(
      minimumUpgradeBalanceMutez({
        account: { pk },
        needsReveal: false,
        mode: "rotate",
      })
    ).toBe(
      Number(VIENNA_ACCOUNT_OPERATION_LIMITS.fee) +
        ML_DSA_44_PUBLIC_KEY_BYTES * DEFAULT_UPGRADE_COST_PER_BYTE +
        UPGRADE_BALANCE_BUFFER_MUTEZ
    );
  });
});
