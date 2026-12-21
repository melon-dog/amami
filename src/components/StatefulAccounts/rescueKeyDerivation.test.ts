import { mnemonic1 } from "@amami/test-utils";

import {
  CURRENT_RESCUE_KEY_DERIVATION,
  deriveRescueKeyFromSeed,
  matchRescueKey,
} from "./rescueKeyDerivation";

const accountPkh = "tz1VSUr8wwNhLAzempoch5d6hLRiTh8Cjcjb";

describe("rescueKeyDerivation", () => {
  it("derives the same rescue key from the same seed and account", () => {
    const first = CURRENT_RESCUE_KEY_DERIVATION.derive({
      mnemonic: mnemonic1,
      accountPkh,
      index: 0,
    });
    const second = CURRENT_RESCUE_KEY_DERIVATION.derive({
      mnemonic: mnemonic1,
      accountPkh,
      index: 0,
    });

    expect(first).toEqual(second);
    expect(first.publicKey).toMatch(/^SLpk/);
    expect(first.secretKey).toMatch(/^SLsk/);
  });

  it("derives different keys for different accounts and indices", () => {
    const base = CURRENT_RESCUE_KEY_DERIVATION.derive({
      mnemonic: mnemonic1,
      accountPkh,
      index: 0,
    });
    const otherAccount = CURRENT_RESCUE_KEY_DERIVATION.derive({
      mnemonic: mnemonic1,
      accountPkh: "tz1UZFB9kGauB6F5c2gfJo4hVcvrD8MeJ3Vf",
      index: 0,
    });
    const otherIndex = CURRENT_RESCUE_KEY_DERIVATION.derive({
      mnemonic: mnemonic1,
      accountPkh,
      index: 1,
    });

    expect(otherAccount.publicKey).not.toBe(base.publicKey);
    expect(otherIndex.publicKey).not.toBe(base.publicKey);
  });

  it("moves to the next index when the current key is derived", () => {
    const current = CURRENT_RESCUE_KEY_DERIVATION.derive({
      mnemonic: mnemonic1,
      accountPkh,
      index: 0,
    });

    const next = deriveRescueKeyFromSeed({
      mnemonic: mnemonic1,
      accountPkh,
      currentPublicKey: current.publicKey,
    });

    expect(next).toEqual(
      CURRENT_RESCUE_KEY_DERIVATION.derive({
        mnemonic: mnemonic1,
        accountPkh,
        index: 1,
      })
    );
  });

  it("matches an on-chain rescue key and rejects unknown ones", () => {
    const derived = CURRENT_RESCUE_KEY_DERIVATION.derive({
      mnemonic: mnemonic1,
      accountPkh,
      index: 2,
    });

    expect(
      matchRescueKey({
        mnemonic: mnemonic1,
        accountPkh,
        onChainPublicKey: derived.publicKey,
      })
    ).toEqual(derived);
    expect(
      matchRescueKey({
        mnemonic: mnemonic1,
        accountPkh,
        onChainPublicKey: "SLpk1yg5nCRm73NpN4FZY2QzB2m2o3Z6TZwCgbquKLxsvrAGYkkAMA",
      })
    ).toBeUndefined();
  });
});
