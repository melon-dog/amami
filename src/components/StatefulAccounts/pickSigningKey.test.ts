import { MissingKeyringSecretError } from "@amami/state";

import {
  NO_LOCAL_KEYRING_SECRET_ERROR,
  pickSigningKey,
} from "./pickSigningKey";

const defaultKey = { name: "default", scheme: "ml-dsa-44" };
const p256Key = { name: "p256", scheme: "p256" };

describe("pickSigningKey", () => {
  it("prefers the first candidate with a local secret", async () => {
    const getSecret = vi.fn(async (key: { name: string }) => `${key.name}-secret`);

    await expect(pickSigningKey([defaultKey, p256Key], getSecret)).resolves.toEqual({
      candidate: defaultKey,
      secret: "default-secret",
    });
    expect(getSecret).toHaveBeenCalledTimes(1);
  });

  it("falls back to another key when the default secret is missing", async () => {
    const getSecret = vi.fn(async (key: { name: string }) => {
      if (key.name === "default") {
        throw new MissingKeyringSecretError("default");
      }
      return `${key.name}-secret`;
    });

    await expect(pickSigningKey([defaultKey, p256Key], getSecret)).resolves.toEqual({
      candidate: p256Key,
      secret: "p256-secret",
    });
  });

  it("reports when no candidate has a local secret", async () => {
    const getSecret = vi.fn(async (key: { name: string }) => {
      throw new MissingKeyringSecretError(key.name);
    });

    await expect(pickSigningKey([defaultKey, p256Key], getSecret)).rejects.toThrow(
      NO_LOCAL_KEYRING_SECRET_ERROR
    );
  });

  it("propagates errors which are not missing secrets", async () => {
    const getSecret = vi.fn(async () => {
      throw new Error("Error decrypting data: Invalid password");
    });

    await expect(pickSigningKey([defaultKey, p256Key], getSecret)).rejects.toThrow(
      "Invalid password"
    );
    expect(getSecret).toHaveBeenCalledTimes(1);
  });
});
