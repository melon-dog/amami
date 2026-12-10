import { mockImplicitAddress } from "@amami/tezos";
import { createOriginationOperation } from "@taquito/taquito";

import { contract, makeStorageJSON } from "./contract";

describe("makeStorageJSON", () => {
  it("returns a storage that Taquito can encode", async () => {
    const owner = mockImplicitAddress(0).pkh;
    const storage = makeStorageJSON(owner, [owner], "1");

    const operation = await createOriginationOperation({ code: contract, storage });

    expect(operation.script.storage).toBeDefined();
  });
});
