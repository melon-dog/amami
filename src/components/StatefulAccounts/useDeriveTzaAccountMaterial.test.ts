import {
  type AmamiStore,
  isDerivedPqKey,
  makeStore,
  nextSlip28AccountIndex,
} from "@amami/state";
import { mnemonic1 } from "@amami/test-utils";

import { useDeriveTzaAccountMaterial } from "./useDeriveTzaAccountMaterial";
import { renderHook } from "../../mocks/testUtils";

const deriveWith = async (store: AmamiStore) => {
  const { result } = renderHook(() => useDeriveTzaAccountMaterial(), { store });
  return result.current({ mnemonic: mnemonic1, seedFingerPrint: "print1" });
};

describe("useDeriveTzaAccountMaterial", () => {
  it("derives the keyring, salt and address from the seed", async () => {
    const store = makeStore();
    const material = await deriveWith(store);

    expect(material.address.startsWith("tza")).toBe(true);
    expect(material.keys.map(key => key.name)).toEqual([
      "default",
      "rescue_key",
    ]);
    expect(material.keys.map(key => key.scheme)).toEqual([
      "ml-dsa-44",
      "slh-dsa-sha2-128s",
    ]);
    expect(material.accountIndex).toBe(0);
    expect(material.derivationPath).toBe("44'/1729'/0'/0'");
    const cached = store.getState().settings.pqDerivedKeys.print1 ?? [];
    expect(cached.map(key => key.scheme).sort()).toEqual([
      "ml-dsa-44",
      "slh-dsa-sha2-128s",
    ]);
    expect(
      material.keys.every(key =>
        isDerivedPqKey(store.getState().settings, "print1", key.publicKey)
      )
    ).toBe(true);
  });

  it("derives a reproducible address from the same seed", async () => {
    const first = await deriveWith(makeStore());
    const second = await deriveWith(makeStore());

    expect(second.address).toBe(first.address);
    expect(second.salt).toBe(first.salt);
    expect(second.keys.map(key => key.publicKey)).toEqual(
      first.keys.map(key => key.publicKey)
    );
  });

  it("records the SLIP-28 index and never reuses it", async () => {
    const store = makeStore();
    const first = await deriveWith(store);
    const second = await deriveWith(store);

    expect(second.accountIndex).toBe(first.accountIndex + 1);
    expect(second.address).not.toBe(first.address);
    expect(nextSlip28AccountIndex(store.getState().settings, "print1")).toBe(2);
    expect(
      store.getState().settings.slip28AccountIndices.print1?.[first.address]
    ).toBe(first.accountIndex);
  });
});
