import { VIENNANET } from "@amami/tezos";

import { usePendingKeyringSecretNames } from "./vienna";
import { accountsActions, networksActions } from "../slices";
import { type AmamiStore, makeStore } from "../store";
import { renderHook } from "../testUtils";

const pkh = "tz1PendingSecretTest";
const encryptedSecretKey = { iv: "00", salt: "00", data: "00" };

let store: AmamiStore;

beforeEach(() => {
  store = makeStore();
});

const stageSecret = (keyName: string, networkName = "mainnet") =>
  store.dispatch(
    accountsActions.stagePendingKeyringSecret({
      networkName,
      pkh,
      keyName,
      encryptedSecretKey,
      publicKey: "SLpk1",
      stagedAt: 1,
    })
  );

describe("usePendingKeyringSecretNames", () => {
  it("lists the staged key names of the selected network", () => {
    stageSecret("rescue_key");
    stageSecret("default");

    const { result } = renderHook(() => usePendingKeyringSecretNames(pkh), {
      store,
    });

    expect(result.current).toEqual(["rescue_key", "default"]);
  });

  it("ignores secrets staged on another network", () => {
    store.dispatch(networksActions.setCurrent(VIENNANET));
    stageSecret("rescue_key");

    const { result } = renderHook(() => usePendingKeyringSecretNames(pkh), {
      store,
    });

    expect(result.current).toEqual([]);
  });
});
