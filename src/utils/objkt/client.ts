import { type RawPkh, getIPFSurl } from "@amami/tezos";
import { uniq } from "@amami/utils";

const OBJKT_GRAPHQL_URL = "https://data.objkt.com/v3/graphql";
const OBJKT_LOGO_BATCH_SIZE = 100;

const WALLET_LOGOS_QUERY = `
  query WalletLogos($addresses: [String!]!) {
    holder(where: { address: { _in: $addresses } }) {
      address
      logo
    }
  }
`;

export type ObjktLogos = Record<RawPkh, string | null>;

type ObjktHolder = {
  address: string;
  logo: string | null;
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

const toHolder = (value: unknown): ObjktHolder | null => {
  if (!isRecord(value) || typeof value.address !== "string") {
    return null;
  }

  return {
    address: value.address,
    logo: typeof value.logo === "string" ? value.logo : null,
  };
};

const normalizeLogo = (logo: string | null): string | null => {
  if (!logo) {
    return null;
  }

  if (logo.startsWith("https://") || logo.startsWith("ipfs://")) {
    return logo;
  }

  return null;
};

const chunk = <T>(values: T[], size: number): T[][] => {
  const result: T[][] = [];

  for (let index = 0; index < values.length; index += size) {
    result.push(values.slice(index, index + size));
  }

  return result;
};

const fetchChunk = async (addresses: RawPkh[]): Promise<ObjktLogos> => {
  const result: ObjktLogos = Object.fromEntries(addresses.map(pkh => [pkh, null]));

  try {
    const response = await fetch(OBJKT_GRAPHQL_URL, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        query: WALLET_LOGOS_QUERY,
        variables: { addresses },
      }),
      referrerPolicy: "no-referrer",
    });

    if (!response.ok) {
      return result;
    }

    const json: unknown = await response.json();
    if (!isRecord(json) || !isRecord(json.data) || !Array.isArray(json.data.holder)) {
      return result;
    }

    const requested = new Set(addresses);
    for (const rawHolder of json.data.holder) {
      const holder = toHolder(rawHolder);
      if (!holder || !requested.has(holder.address)) {
        continue;
      }

      result[holder.address] = normalizeLogo(holder.logo);
    }
  } catch {
    // Avatars are non-critical: keep the automatic fallback.
    return result;
  }

  return result;
};

/**
 * Fetches the objkt profile logos for the given addresses in batches.
 * Missing holders, failed requests and unsupported logo schemes resolve to `null`.
 */
export const fetchObjktLogos = async (pkhs: RawPkh[]): Promise<ObjktLogos> => {
  const addresses = uniq(pkhs).sort();
  if (addresses.length === 0) {
    return {};
  }

  const chunks = chunk(addresses, OBJKT_LOGO_BATCH_SIZE);
  const results = await Promise.all(chunks.map(fetchChunk));

  return Object.assign({}, ...results) as ObjktLogos;
};

export const getObjktAvatarUrl = (pkh: RawPkh) => `https://avatar.objkt.com/v1/${pkh}`;

export const resolveObjktLogoUrl = (logo: string): string | null => {
  if (logo.startsWith("ipfs://")) {
    return getIPFSurl(logo) ?? null;
  }

  if (logo.startsWith("https://")) {
    return logo;
  }

  return null;
};
