import { enabledSocialProviders, socialIdentityLabel, socialProviderLabel } from "./providers";

describe("social providers", () => {
  it("only enables configured providers", () => {
    expect(enabledSocialProviders().map(provider => provider.id)).toEqual(["google", "twitter"]);
  });

  it("labels providers and identities", () => {
    expect(socialProviderLabel("google")).toBe("Google");
    expect(socialProviderLabel("twitter")).toBe("X");
    expect(socialIdentityLabel({ provider: "google", userId: "1" })).toBe("Google");
    expect(
      socialIdentityLabel({ provider: "google", userId: "1", email: "user@example.com" })
    ).toBe("user@example.com");
    expect(socialIdentityLabel({ provider: "twitter", userId: "1", username: "amami" })).toBe(
      "@amami"
    );
    expect(
      socialIdentityLabel({ provider: "twitter", userId: "1", username: "amami", name: "Amami" })
    ).toBe("Amami (@amami)");
  });
});
