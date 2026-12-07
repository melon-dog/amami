import { type RawPkh } from "@amami/tezos";

export const OBJKT_LOGO_CACHE_TTL = 30 * 24 * 60 * 60 * 1000;

const CACHE_PREFIX = "objkt-logo:";

type CacheEntry = {
  logo: string;
  expiresAt: number;
};

const cacheKey = (pkh: RawPkh) => `${CACHE_PREFIX}${pkh}`;

const getStorage = (): Storage | undefined => {
  try {
    return typeof localStorage === "undefined" ? undefined : localStorage;
  } catch {
    return undefined;
  }
};

const isCacheEntry = (value: unknown): value is CacheEntry =>
  typeof value === "object" &&
  value !== null &&
  typeof (value as CacheEntry).logo === "string" &&
  typeof (value as CacheEntry).expiresAt === "number";

export const readCachedLogo = (pkh: RawPkh): string | undefined => {
  const storage = getStorage();
  if (!storage) {
    return undefined;
  }

  const key = cacheKey(pkh);

  try {
    const raw = storage.getItem(key);
    if (!raw) {
      return undefined;
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch {
      storage.removeItem(key);
      return undefined;
    }

    if (!isCacheEntry(parsed) || parsed.expiresAt <= Date.now()) {
      storage.removeItem(key);
      return undefined;
    }

    return parsed.logo;
  } catch {
    return undefined;
  }
};

export const readCachedLogos = (pkhs: RawPkh[]): Record<RawPkh, string> => {
  const result: Record<RawPkh, string> = {};

  for (const pkh of pkhs) {
    const logo = readCachedLogo(pkh);
    if (logo) {
      result[pkh] = logo;
    }
  }

  return result;
};

export const writeCachedLogo = (pkh: RawPkh, logo: string) => {
  const storage = getStorage();
  if (!storage) {
    return;
  }

  try {
    const entry: CacheEntry = {
      logo,
      expiresAt: Date.now() + OBJKT_LOGO_CACHE_TTL,
    };
    storage.setItem(cacheKey(pkh), JSON.stringify(entry));
  } catch {
    // The cache is best-effort; avatars keep working without it.
    return;
  }
};
