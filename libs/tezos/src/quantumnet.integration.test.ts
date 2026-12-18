import {
  decodeSignature,
  encodePublicKey,
  encodeSecretKey,
  getScheme,
  pkhFromPublicKey,
} from "@amami/pq-crypto";
import { LocalForger } from "@taquito/local-forging";
import { OpKind, type OperationContents } from "@taquito/rpc";
import { InMemorySigner } from "@taquito/signer";

import { QUANTUMNET } from "./Network";

const RUN = process.env.QUANTUMNET_E2E === "1";
const FAUCET_URL = "https://quantumnet-faucet.pqpark.dal.nomadic-labs.com";

const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

const request = async (url: string, init?: RequestInit): Promise<string> => {
  const response = await fetch(url, init);
  const text = await response.text();
  if (!response.ok) {
    throw new Error(`Request failed (${response.status}) ${url}: ${text.slice(0, 500)}`);
  }
  return text;
};

const rpcGet = async <T>(path: string): Promise<T> =>
  JSON.parse(await request(`${QUANTUMNET.rpcUrl}${path}`)) as T;

const rpcPost = async <T>(path: string, body: unknown): Promise<T> =>
  JSON.parse(
    await request(`${QUANTUMNET.rpcUrl}${path}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    })
  ) as T;

const getBalance = async (pkh: string): Promise<string> =>
  rpcGet<string>(`/chains/main/blocks/head/context/contracts/${pkh}/balance`);

const sendFromFaucet = async (pkh: string, amount: number): Promise<void> => {
  let lastError: unknown;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      await request(`${FAUCET_URL}/api/send`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ to: pkh, amount }),
      });
      return;
    } catch (error) {
      lastError = error;
      await sleep(2000);
    }
  }
  throw lastError;
};

const waitForFunding = async (pkh: string, timeoutMs = 120_000): Promise<string> => {
  const startedAt = Date.now();
  while (Date.now() - startedAt < timeoutMs) {
    try {
      const balance = await getBalance(pkh);
      if (Number(balance) > 0) {
        return balance;
      }
    } catch {
      // The faucet operation may not have been included yet.
    }
    await sleep(3000);
  }
  throw new Error(`Timed out waiting for faucet funding of ${pkh}`);
};

const waitForOperation = async (
  opHash: string,
  fromLevel: number,
  timeoutMs = 180_000
): Promise<number> => {
  const startedAt = Date.now();
  let checkedUpTo = fromLevel - 1;
  while (Date.now() - startedAt < timeoutMs) {
    const head = await rpcGet<{ level: number }>("/chains/main/blocks/head/header");
    for (let level = checkedUpTo + 1; level <= head.level; level++) {
      const passes = await rpcGet<Array<Array<{ hash: string }>>>(
        `/chains/main/blocks/${level}/operations`
      );
      if (passes.flat().some(operation => operation.hash === opHash)) {
        return level;
      }
      checkedUpTo = level;
    }
    await sleep(2000);
  }
  throw new Error(`Timed out waiting for operation ${opHash}`);
};

describe.skipIf(!RUN)("Quantumnet tz5 end-to-end spike", () => {
  beforeAll(() => {
    vi.unstubAllGlobals();
  });

  it(
    "funds a tz5 account, reveals its ML-DSA-44 key and transfers tez",
    async () => {
      const scheme = getScheme("ml-dsa-44");
      const senderKeys = scheme.keygen(
        crypto.getRandomValues(new Uint8Array(scheme.lengths.seed))
      );
      const senderPk = encodePublicKey("ml-dsa-44", senderKeys.publicKey);
      const senderPkh = pkhFromPublicKey("ml-dsa-44", senderPk);
      const senderMdsk = encodeSecretKey("ml-dsa-44", {
        sk: senderKeys.secretKey,
        pk: senderKeys.publicKey,
      });

      const recipientKeys = scheme.keygen(
        crypto.getRandomValues(new Uint8Array(scheme.lengths.seed))
      );
      const recipientPkh = pkhFromPublicKey(
        "ml-dsa-44",
        encodePublicKey("ml-dsa-44", recipientKeys.publicKey)
      );

      const faucetInfo = JSON.parse(await request(`${FAUCET_URL}/api/info`)) as {
        defaultAmount?: number;
      };
      const fundAmount = faucetInfo.defaultAmount ?? 100;
      await sendFromFaucet(senderPkh, fundAmount);
      await waitForFunding(senderPkh);

      const startingLevel = Number(
        await rpcGet<{ level: number }>("/chains/main/blocks/head/header").then(h => h.level)
      );
      const branch = await rpcGet<string>("/chains/main/blocks/head/hash");
      const chainId = await rpcGet<string>("/chains/main/chain_id");
      const counter = Number(
        await rpcGet<string>(
          `/chains/main/blocks/head/context/contracts/${senderPkh}/counter`
        )
      );
      const managerKey = await rpcGet<string | null>(
        `/chains/main/blocks/head/context/contracts/${senderPkh}/manager_key`
      ).catch(() => null);

      const contents: OperationContents[] = [];
      let nextCounter = counter + 1;
      if (!managerKey) {
        contents.push({
          kind: OpKind.REVEAL,
          source: senderPkh,
          fee: "10000",
          counter: String(nextCounter++),
          gas_limit: "10000",
          storage_limit: "0",
          public_key: senderPk,
        });
      }
      contents.push({
        kind: OpKind.TRANSACTION,
        source: senderPkh,
        fee: "8000",
        counter: String(nextCounter),
        gas_limit: "5000",
        storage_limit: "1000",
        amount: "1000",
        destination: recipientPkh,
      });

      const forger = new LocalForger();
      const opbytes = await forger.forge({ branch, contents });
      const signer = new InMemorySigner(senderMdsk);
      const signed = await signer.sign(opbytes, new Uint8Array([3]));

      expect(signed.sig.startsWith("mdsig")).toBe(true);
      const signatureBytes = decodeSignature("ml-dsa-44", signed.sig);
      expect(signed.sbytes.endsWith(`ff04${Buffer.from(signatureBytes).toString("hex")}`)).toBe(
        true
      );

      await rpcPost("/chains/main/blocks/head/helpers/scripts/simulate_operation", {
        operation: { branch, contents, signature: signed.sig },
        chain_id: chainId,
      });

      const opHash = await rpcPost<string>("/injection/operation?chain=main", signed.sbytes);
      const includedLevel = await waitForOperation(opHash, startingLevel);

      expect(typeof opHash === "string" && opHash.length >= 50).toBe(true);
      expect(includedLevel).toBeGreaterThanOrEqual(startingLevel);
      expect(await getBalance(recipientPkh)).toBe("1000");
      expect(
        await rpcGet<string>(
          `/chains/main/blocks/head/context/contracts/${senderPkh}/manager_key`
        )
      ).toBe(senderPk);
    },
    300_000
  );
});
