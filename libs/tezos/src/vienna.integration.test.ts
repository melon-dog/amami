import { VIENNANET } from "./Network";

const RUN = process.env.VIENNA_E2E === "1";
const FAUCET_API = "https://faucet.viennanet.teztnets.com/api";

const request = async (url: string): Promise<unknown> => {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Request failed (${response.status}) ${url}`);
  }
  return response.json();
};

describe.skipIf(!RUN)("Vienna testnet smoke checks", () => {
  beforeAll(() => {
    vi.unstubAllGlobals();
  });

  it("exposes the Vienna upgrader and keyring RPC endpoints", async () => {
    const header = (await request(
      `${VIENNANET.rpcUrl}/chains/main/blocks/head/header`
    )) as { protocol?: string };
    expect(typeof header.protocol).toBe("string");

    const upgrader = await request(
      `${VIENNANET.rpcUrl}/chains/main/blocks/head/context/upgrader/contract_hash`
    );
    expect(typeof upgrader).toBe("string");
    expect(String(upgrader)).toMatch(/^KT1/);

    const chainId = await request(`${VIENNANET.rpcUrl}/chains/main/chain_id`);
    expect(typeof chainId).toBe("string");
  });

  it("answers with the configured faucet metadata", async () => {
    const info = (await request(`${FAUCET_API}/info`)) as {
      address?: string;
    };
    expect(info.address).toMatch(/^tz/);
  });
});
