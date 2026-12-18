import { expect } from "@playwright/test";
import { InMemorySigner } from "@taquito/signer";
import { TezosToolkit } from "@taquito/taquito";

import { SHADOWNET_RPC, readChainFixtures, runAndWaitForCounter } from "./chain";
import { fetchWithRetry, isRetryableStatus } from "./http";
import { transferFA12, transferFA2 } from "./token";
import { TZKT_API } from "./tzkt";
import { SEED, derivePkh } from "./wallet";

const MIN_MULTISIG_BALANCE_MUTEZ = 20_000_000;
const TOKEN_TOP_UP_AMOUNT = "10";
const TOKEN_MIN_BALANCE = 10;

const getSeedToolkit = (fromIndex = 0) => {
  const tezos = new TezosToolkit(SHADOWNET_RPC);
  tezos.setSignerProvider(
    InMemorySigner.fromMnemonic({
      mnemonic: SEED,
      curve: "ed25519",
      derivationPath: `44'/1729'/${fromIndex}'/0'`,
    })
  );

  return tezos;
};

export const getTezBalance = async (pkh: string): Promise<number> => {
  const response = await fetchWithRetry(`${TZKT_API}/v1/accounts/${pkh}`);
  if (!response.ok) {
    if (isRetryableStatus(response.status)) {
      throw new Error(`TzKT account request failed (${response.status})`);
    }
    return 0;
  }
  const account = await response.json();

  return Number(account.balance ?? 0);
};

export const getTokenBalanceRaw = async (
  pkh: string,
  contract: string,
  tokenId: string
): Promise<number> => {
  const response = await fetchWithRetry(
    `${TZKT_API}/v1/tokens/balances?account=${pkh}&token.contract=${contract}` +
      `&token.tokenId=${tokenId}`
  );
  if (!response.ok) {
    if (isRetryableStatus(response.status)) {
      throw new Error(`TzKT token balance request failed (${response.status})`);
    }
    return 0;
  }
  const balances = await response.json();

  return Number(balances[0]?.balance ?? 0);
};

export const transferTezFromSeed = async ({
  to,
  amountMutez,
  fromIndex = 0,
}: {
  to: string;
  amountMutez: number;
  fromIndex?: number;
}) => {
  await runAndWaitForCounter(derivePkh(fromIndex), async () => {
    await getSeedToolkit(fromIndex).contract.transfer({
      to,
      amount: amountMutez / 1_000_000,
    });
  });
};

export const fundNativeMultisig = async (
  address: string,
  targetMutez = MIN_MULTISIG_BALANCE_MUTEZ
) => {
  const balance = await getTezBalance(address);
  if (balance >= targetMutez) {
    return;
  }

  await transferTezFromSeed({ to: address, amountMutez: targetMutez - balance });
  await expect
    .poll(() => getTezBalance(address), { timeout: 120_000 })
    .toBeGreaterThanOrEqual(targetMutez);
};

const findSeedIndex = (pkh: string) => {
  for (let index = 0; index <= 20; index += 1) {
    if (derivePkh(index) === pkh) {
      return index;
    }
  }

  return undefined;
};

const ensureNftAt = async (address: string, contract: string) => {
  if ((await getTokenBalanceRaw(address, contract, "1")) > 0) {
    return;
  }

  const response = await fetchWithRetry(
    `${TZKT_API}/v1/tokens/balances?token.contract=${contract}&token.tokenId=1`
  );
  if (!response.ok) {
    throw new Error(`TzKT NFT holders request failed (${response.status})`);
  }
  const balances: Array<{ account: { address: string }; balance: string }> =
    await response.json();
  const holder = balances.find(({ balance }) => Number(balance) > 0)?.account.address;
  if (!holder) {
    throw new Error("The E2E NFT does not exist on Shadownet");
  }
  if (holder === address) {
    return;
  }

  const fromIndex = findSeedIndex(holder);
  if (fromIndex === undefined) {
    throw new Error(`The E2E NFT is held by an unknown address: ${holder}`);
  }

  if ((await getTezBalance(holder)) < 100_000) {
    await transferTezFromSeed({ to: holder, amountMutez: 200_000 });
  }

  await transferFA2({
    contract,
    fromIndex,
    to: address,
    tokenId: "1",
    amount: "1",
  });
  await expect
    .poll(() => getTokenBalanceRaw(address, contract, "1"), { timeout: 120_000 })
    .toBe(1);
};

const SEED_TOKEN_RESERVE = 10;

/**
 * Keeps the seed wallet (the account imported by the specs) supplied with a
 * token fixture. Previous runs may have moved tokens to other accounts derived
 * from the same seed, so gather them back before a spec needs to transfer.
 */
export const ensureSeedTokenBalance = async ({
  standard,
  contract,
  tokenId = "0",
  minRaw = SEED_TOKEN_RESERVE,
}: {
  standard: "fa12" | "fa2";
  contract: string;
  tokenId?: string;
  minRaw?: number;
}) => {
  const seed = derivePkh(0);
  const seedBalance = await getTokenBalanceRaw(seed, contract, tokenId);
  if (seedBalance >= minRaw) {
    return;
  }

  const holders: Array<{ index: number; balance: number }> = [];
  for (let index = 1; index <= 20; index += 1) {
    const balance = await getTokenBalanceRaw(derivePkh(index), contract, tokenId);
    if (balance > 0) {
      holders.push({ index, balance });
    }
  }
  holders.sort((a, b) => b.balance - a.balance);

  let missing = minRaw - seedBalance;
  for (const { index, balance } of holders) {
    if (missing <= 0) {
      break;
    }
    const holder = derivePkh(index);
    if ((await getTezBalance(holder)) < 100_000) {
      await transferTezFromSeed({ to: holder, amountMutez: 200_000 });
    }
    const amount = Math.min(balance, missing);
    if (standard === "fa12") {
      await transferFA12({
        contract,
        fromIndex: index,
        to: seed,
        amount: String(amount),
      });
    } else {
      await transferFA2({
        contract,
        fromIndex: index,
        to: seed,
        tokenId,
        amount: String(amount),
      });
    }
    missing -= amount;
  }

  await expect
    .poll(() => getTokenBalanceRaw(seed, contract, tokenId), { timeout: 120_000 })
    .toBeGreaterThanOrEqual(minRaw);
};

export const prepareNativeMultisigTokens = async (address: string) => {
  const fixtures = readChainFixtures();
  if (!fixtures) {
    throw new Error("Missing .e2e-chain.json fixtures");
  }

  if (
    (await getTokenBalanceRaw(address, fixtures.fa12, "0")) < TOKEN_MIN_BALANCE
  ) {
    await ensureSeedTokenBalance({ standard: "fa12", contract: fixtures.fa12 });
    await transferFA12({
      contract: fixtures.fa12,
      fromIndex: 0,
      to: address,
      amount: TOKEN_TOP_UP_AMOUNT,
    });
  }

  if (
    (await getTokenBalanceRaw(address, fixtures.fa2, "0")) < TOKEN_MIN_BALANCE
  ) {
    await ensureSeedTokenBalance({
      standard: "fa2",
      contract: fixtures.fa2,
      tokenId: "0",
    });
    await transferFA2({
      contract: fixtures.fa2,
      fromIndex: 0,
      to: address,
      tokenId: "0",
      amount: TOKEN_TOP_UP_AMOUNT,
    });
  }

  await ensureNftAt(address, fixtures.fa2);
};

export const getManagerKey = async (pkh: string): Promise<string | null> => {
  const response = await fetchWithRetry(
    `${SHADOWNET_RPC}/chains/main/blocks/head/context/contracts/${pkh}/manager_key`
  );
  if (!response.ok) {
    if (isRetryableStatus(response.status)) {
      throw new Error(`Could not read manager key for ${pkh}: ${response.status}`);
    }
    return null;
  }
  const managerKey = await response.json().catch(() => null);

  return typeof managerKey === "string" ? managerKey : null;
};

export const waitForMultisigRevealed = async (pkh: string, publicKey: string) => {
  await expect
    .poll(() => getManagerKey(pkh), { timeout: 180_000 })
    .toBe(publicKey);
};

export const hasFinalizableUnstake = async (pkh: string): Promise<boolean> => {
  const response = await fetchWithRetry(
    `${SHADOWNET_RPC}/chains/main/blocks/head/context/contracts/${pkh}/unstake_requests`
  );
  if (!response.ok) {
    if (isRetryableStatus(response.status)) {
      throw new Error(`Could not read unstake requests for ${pkh}: ${response.status}`);
    }
    return false;
  }
  const data = await response.json().catch(() => null);

  return Array.isArray(data?.finalizable) && data.finalizable.length > 0;
};
