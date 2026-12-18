import { type APIRequestContext, type Page } from "@playwright/test";

import { expect, test } from "../../helpers/test-fixtures";
import { signOperation } from "../../helpers/actions";
import { selectNetwork, waitForBalance } from "../../helpers/app";
import { readChainFixtures } from "../../helpers/chain";
import { ensureSeedTokenBalance } from "../../helpers/native-multisig-chain";
import { importMnemonic } from "../../helpers/onboarding";
import { getTokenBalance } from "../../helpers/tzkt";
import { SEED, derivePkh } from "../../helpers/wallet";

const fixtures = readChainFixtures();

test.skip(!SEED || !fixtures, "requires E2E_WALLET_SEED and the chain setup");

const tokenRow = (page: Page, { contract, name }: { contract: string; name: string }) =>
  page
    .getByTestId("token-tile")
    .filter({ hasText: name })
    // Balances from previously deployed test contracts share the same name.
    .filter({ hasText: contract.slice(0, 5) });

const SEND_AMOUNT_RAW = 1;
const SEND_AMOUNT = (SEND_AMOUNT_RAW / 1_000_000).toFixed(6);

/**
 * Sends a fixed minimum amount, so the spec can run repeatedly without
 * halving (and eventually draining) the test token supply.
 */
const sendToken = async (
  page: Page,
  request: APIRequestContext,
  { contract, name, recipient }: { contract: string; name: string; recipient: string }
) => {
  const balanceBefore = await getTokenBalance(request, { account: recipient, contract });

  const row = tokenRow(page, { contract, name });
  await expect(row).toBeVisible({ timeout: 60_000 });
  await row.getByRole("button", { name: "Send" }).click();

  await page.getByPlaceholder("0.000001").fill(SEND_AMOUNT);
  await page.getByPlaceholder("Enter address or contact name").fill(recipient);
  await page.getByRole("button", { name: "Preview" }).click();
  await signOperation(page);

  await expect
    .poll(() => getTokenBalance(request, { account: recipient, contract }), { timeout: 120_000 })
    .toBe(balanceBefore + SEND_AMOUNT_RAW);
};

test.beforeEach(async ({ page }) => {
  test.setTimeout(300_000);
  await ensureSeedTokenBalance({ standard: "fa12", contract: fixtures!.fa12 });
  await ensureSeedTokenBalance({
    standard: "fa2",
    contract: fixtures!.fa2,
    tokenId: "0",
  });
  await importMnemonic(page, { mnemonic: SEED, name: "E2E" });
  await selectNetwork(page, "shadownet");
  await waitForBalance(page);
  await page.goto("/#/tokens");
});

test("sends FA1.2 tokens", async ({ page, request }) => {
  test.setTimeout(240_000);

  await sendToken(page, request, {
    contract: fixtures!.fa12,
    name: "E2E FA1.2",
    recipient: derivePkh(5),
  });
});

test("sends FA2 tokens", async ({ page, request }) => {
  test.setTimeout(240_000);

  await sendToken(page, request, {
    contract: fixtures!.fa2,
    name: fixtures!.tokenName,
    recipient: derivePkh(6),
  });
});
