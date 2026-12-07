import { fetchObjktLogos, getObjktAvatarUrl, resolveObjktLogoUrl } from "./client";

const mockResponse = (body: unknown, ok = true) =>
  ({ ok, json: async () => body }) as unknown as Response;

const mockHolderResponse = (holders: { address: string; logo: string | null }[]) =>
  mockResponse({ data: { holder: holders } });

describe("objkt client", () => {
  beforeEach(() => {
    vi.mocked(fetch).mockReset();
  });

  it("builds the automatic avatar url", () => {
    expect(getObjktAvatarUrl("tz1abc")).toBe("https://avatar.objkt.com/v1/tz1abc");
  });

  it("resolves ipfs logos through the gateway", () => {
    expect(resolveObjktLogoUrl("ipfs://QmLogo")).toBe("https://ipfs.fileship.xyz/QmLogo");
    expect(resolveObjktLogoUrl("https://cdn.example/logo.png")).toBe(
      "https://cdn.example/logo.png"
    );
    expect(resolveObjktLogoUrl("javascript:alert(1)")).toBeNull();
  });

  describe("fetchObjktLogos", () => {
    it("returns an empty map without fetching when there are no addresses", async () => {
      await expect(fetchObjktLogos([])).resolves.toEqual({});
      expect(fetch).not.toHaveBeenCalled();
    });

    it("fetches the logos in a single batch", async () => {
      vi.mocked(fetch).mockResolvedValue(
        mockHolderResponse([
          { address: "tz1a", logo: "https://cdn.example/a.png" },
          { address: "tz1b", logo: null },
        ])
      );

      await expect(fetchObjktLogos(["tz1a", "tz1b"])).resolves.toEqual({
        tz1a: "https://cdn.example/a.png",
        tz1b: null,
      });

      expect(fetch).toHaveBeenCalledTimes(1);

      const [url, init] = vi.mocked(fetch).mock.calls[0];
      expect(url).toBe("https://data.objkt.com/v3/graphql");
      expect(init?.method).toBe("POST");
      expect(init?.headers).toEqual({ "content-type": "application/json" });
      expect(JSON.parse(String(init?.body))).toEqual({
        query: expect.stringContaining("holder"),
        variables: { addresses: ["tz1a", "tz1b"] },
      });
    });

    it("deduplicates and sorts the requested addresses", async () => {
      vi.mocked(fetch).mockResolvedValue(mockHolderResponse([]));

      await fetchObjktLogos(["tz1c", "tz1a", "tz1c", "tz1b"]);

      const [, init] = vi.mocked(fetch).mock.calls[0];
      const body = JSON.parse(String(init?.body)) as {
        variables: { addresses: string[] };
      };
      expect(body.variables.addresses).toEqual(["tz1a", "tz1b", "tz1c"]);
    });

    it("keeps https and ipfs logos but rejects other schemes", async () => {
      vi.mocked(fetch).mockResolvedValue(
        mockHolderResponse([
          { address: "tz1a", logo: "https://cdn.example/a.png" },
          { address: "tz1b", logo: "ipfs://QmLogo" },
          { address: "tz1c", logo: "javascript:alert(1)" },
          { address: "tz1d", logo: "http://cdn.example/d.png" },
        ])
      );

      await expect(fetchObjktLogos(["tz1a", "tz1b", "tz1c", "tz1d"])).resolves.toEqual({
        tz1a: "https://cdn.example/a.png",
        tz1b: "ipfs://QmLogo",
        tz1c: null,
        tz1d: null,
      });
    });

    it("ignores holders that were not requested", async () => {
      vi.mocked(fetch).mockResolvedValue(
        mockHolderResponse([
          { address: "tz1a", logo: "https://cdn.example/a.png" },
          { address: "tz1other", logo: "https://cdn.example/other.png" },
        ])
      );

      await expect(fetchObjktLogos(["tz1a"])).resolves.toEqual({
        tz1a: "https://cdn.example/a.png",
      });
    });

    it("returns nulls when the request fails", async () => {
      vi.mocked(fetch).mockRejectedValue(new Error("offline"));

      await expect(fetchObjktLogos(["tz1a"])).resolves.toEqual({ tz1a: null });
    });

    it("returns nulls when objkt responds with an invalid payload", async () => {
      vi.mocked(fetch).mockResolvedValue(mockResponse({ data: null }));

      await expect(fetchObjktLogos(["tz1a"])).resolves.toEqual({ tz1a: null });
    });

    it("chunks large address lists to keep requests small", async () => {
      const addresses = Array.from({ length: 101 }, (_, index) => `tz1test${index}`);
      vi.mocked(fetch).mockResolvedValue(mockResponse({ data: { holder: [] } }));

      await fetchObjktLogos(addresses);

      expect(fetch).toHaveBeenCalledTimes(2);

      const firstBody = JSON.parse(String(vi.mocked(fetch).mock.calls[0][1]?.body)) as {
        variables: { addresses: string[] };
      };
      const secondBody = JSON.parse(String(vi.mocked(fetch).mock.calls[1][1]?.body)) as {
        variables: { addresses: string[] };
      };

      expect(firstBody.variables.addresses).toHaveLength(100);
      expect(secondBody.variables.addresses).toHaveLength(1);
      expect([...firstBody.variables.addresses, ...secondBody.variables.addresses]).toHaveLength(
        101
      );
    });
  });
});
