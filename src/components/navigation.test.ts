import { ALL_NAV_ITEMS, NAV_PATHS, getNavItemLabel, getNavSection } from "./navigation";

describe("getNavSection", () => {
  it("returns the top-level section for nested paths", () => {
    expect(getNavSection("/home")).toBe("/home");
    expect(getNavSection("/home/owner/nft-id")).toBe("/home");
    expect(getNavSection("/nfts")).toBe("/nfts");
    expect(getNavSection("/operations")).toBe("/operations");
    expect(getNavSection("/rewards")).toBe("/rewards");
    expect(getNavSection("/address-book")).toBe("/address-book");
  });

  it("returns undefined for paths outside the side menu", () => {
    expect(getNavSection("/")).toBeUndefined();
    expect(getNavSection("/homefoo")).toBeUndefined();
    expect(getNavSection("/unknown/section")).toBeUndefined();
  });
});

describe("getNavItemLabel", () => {
  it("derives the page title from the navigation registry", () => {
    expect(getNavItemLabel("/home/owner/nft-id")).toBe("Accounts");
    expect(getNavItemLabel("/nfts")).toBe("NFTs");
    expect(getNavItemLabel("/address-book")).toBe("Address Book");
    expect(getNavItemLabel("/unknown")).toBe("Accounts");
  });

  it("registers every navigation path once", () => {
    const paths = ALL_NAV_ITEMS.map(item => item.to);

    expect(new Set(paths).size).toBe(paths.length);
    expect(paths).toEqual(expect.arrayContaining(Object.values(NAV_PATHS)));
  });
});
