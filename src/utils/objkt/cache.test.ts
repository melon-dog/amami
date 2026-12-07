import {
  OBJKT_LOGO_CACHE_TTL,
  readCachedLogo,
  readCachedLogos,
  writeCachedLogo,
} from "./cache";

const cacheKey = (pkh: string) => `objkt-logo:${pkh}`;

describe("objkt logo cache", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("writes and reads a logo with a 30-day expiry", () => {
    writeCachedLogo("tz1a", "https://cdn.example/a.png");

    expect(readCachedLogo("tz1a")).toBe("https://cdn.example/a.png");

    const entry = JSON.parse(localStorage.getItem(cacheKey("tz1a"))!) as {
      logo: string;
      expiresAt: number;
    };
    expect(entry.logo).toBe("https://cdn.example/a.png");
    expect(entry.expiresAt).toBeGreaterThan(Date.now());
    expect(entry.expiresAt).toBeLessThanOrEqual(Date.now() + OBJKT_LOGO_CACHE_TTL);
  });

  it("returns undefined for missing entries", () => {
    expect(readCachedLogo("tz1missing")).toBeUndefined();
  });

  it("removes expired entries", () => {
    localStorage.setItem(
      cacheKey("tz1a"),
      JSON.stringify({ logo: "https://cdn.example/a.png", expiresAt: Date.now() - 1 })
    );

    expect(readCachedLogo("tz1a")).toBeUndefined();
    expect(localStorage.getItem(cacheKey("tz1a"))).toBeNull();
  });

  it("removes malformed entries", () => {
    localStorage.setItem(cacheKey("tz1a"), "{not-json");

    expect(readCachedLogo("tz1a")).toBeUndefined();
    expect(localStorage.getItem(cacheKey("tz1a"))).toBeNull();
  });

  it("removes entries with an invalid shape", () => {
    localStorage.setItem(
      cacheKey("tz1a"),
      JSON.stringify({ logo: 42, expiresAt: Date.now() + 1000 })
    );

    expect(readCachedLogo("tz1a")).toBeUndefined();
    expect(localStorage.getItem(cacheKey("tz1a"))).toBeNull();
  });

  it("reads only the valid cached logos from a list", () => {
    writeCachedLogo("tz1a", "https://cdn.example/a.png");

    expect(readCachedLogos(["tz1a", "tz1b"])).toEqual({
      tz1a: "https://cdn.example/a.png",
    });
  });

  it("does not throw when the storage quota is exceeded", () => {
    vi.mocked(localStorage.setItem).mockImplementationOnce(() => {
      throw new Error("quota exceeded");
    });

    expect(() => writeCachedLogo("tz1a", "https://cdn.example/a.png")).not.toThrow();
  });

});
