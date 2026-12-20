import {
  mockBlsSecretKeyAccount,
  mockLedgerAccount,
  mockMnemonicAccount,
  mockSecretKeyAccount,
} from "@amami/core";
import { MAINNET, VIENNANET } from "@amami/tezos";

import { canUpgradeAccount, getUpgradableAccounts } from "./upgradeEligibility";

describe("upgradeEligibility", () => {
  it("accepts standalone implicit mnemonic and secret-key accounts on experimental networks", () => {
    expect(canUpgradeAccount(mockSecretKeyAccount(0), VIENNANET)).toBe(true);
    expect(canUpgradeAccount(mockMnemonicAccount(0), VIENNANET)).toBe(true);
    expect(canUpgradeAccount(mockBlsSecretKeyAccount(), VIENNANET)).toBe(true);
  });

  it("rejects standard networks, keyring accounts and Ledger accounts", () => {
    expect(canUpgradeAccount(mockSecretKeyAccount(0), MAINNET)).toBe(false);
    expect(
      canUpgradeAccount(
        { ...mockSecretKeyAccount(0), keyring: { keys: [] } },
        VIENNANET
      )
    ).toBe(false);
    expect(canUpgradeAccount(mockLedgerAccount(0), VIENNANET)).toBe(false);
  });

  it("filters the upgradable accounts", () => {
    const secretKey = mockSecretKeyAccount(0);
    const accounts = [secretKey, mockLedgerAccount(1)];

    expect(getUpgradableAccounts(accounts, VIENNANET)).toEqual([secretKey]);
  });
});
