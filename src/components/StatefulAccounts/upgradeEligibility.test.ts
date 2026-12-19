import {
  mockBlsSecretKeyAccount,
  mockLedgerAccount,
  mockMnemonicAccount,
  mockSecretKeyAccount,
} from "@amami/core";
import { MAINNET, VNET } from "@amami/tezos";

import { canUpgradeAccount, getUpgradableAccounts } from "./upgradeEligibility";

describe("upgradeEligibility", () => {
  it("accepts standalone implicit mnemonic and secret-key accounts on experimental networks", () => {
    expect(canUpgradeAccount(mockSecretKeyAccount(0), VNET)).toBe(true);
    expect(canUpgradeAccount(mockMnemonicAccount(0), VNET)).toBe(true);
    expect(canUpgradeAccount(mockBlsSecretKeyAccount(), VNET)).toBe(true);
  });

  it("rejects standard networks, keyring accounts and Ledger accounts", () => {
    expect(canUpgradeAccount(mockSecretKeyAccount(0), MAINNET)).toBe(false);
    expect(
      canUpgradeAccount(
        { ...mockSecretKeyAccount(0), keyring: { keys: [] } },
        VNET
      )
    ).toBe(false);
    expect(canUpgradeAccount(mockLedgerAccount(0), VNET)).toBe(false);
  });

  it("filters the upgradable accounts", () => {
    const secretKey = mockSecretKeyAccount(0);
    const accounts = [secretKey, mockLedgerAccount(1)];

    expect(getUpgradableAccounts(accounts, VNET)).toEqual([secretKey]);
  });
});
