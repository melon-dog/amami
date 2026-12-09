import { deriveSocialMnemonic } from "./kdf";

const PASSPHRASE = "correct horse battery staple 42";

describe("deriveSocialMnemonic", () => {
  it("derives a deterministic 24-word mnemonic", async () => {
    const mnemonic = await deriveSocialMnemonic({
      provider: "google",
      userId: "12345",
      passphrase: PASSPHRASE,
    });

    expect(mnemonic.split(" ")).toHaveLength(24);
    expect(mnemonic).toBe(
      "enter loop shallow giggle detail toast spring learn planet shoe grow finger hero cruel note movie rule picture crew dose wood evidence tuition torch"
    );
    await expect(
      deriveSocialMnemonic({ provider: "google", userId: "12345", passphrase: PASSPHRASE })
    ).resolves.toBe(mnemonic);
  });

  it("depends on the social passphrase", async () => {
    const base = await deriveSocialMnemonic({
      provider: "google",
      userId: "12345",
      passphrase: PASSPHRASE,
    });
    const other = await deriveSocialMnemonic({
      provider: "google",
      userId: "12345",
      passphrase: `${PASSPHRASE}!`,
    });

    expect(other).not.toBe(base);
  });

  it("derives different wallets per provider", async () => {
    const google = await deriveSocialMnemonic({
      provider: "google",
      userId: "12345",
      passphrase: PASSPHRASE,
    });
    const x = await deriveSocialMnemonic({
      provider: "twitter",
      userId: "12345",
      passphrase: PASSPHRASE,
    });

    expect(x).not.toBe(google);
  });
});
