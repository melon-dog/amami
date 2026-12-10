import { mockLedgerAccount } from "@amami/core";
import {
  accountsActions,
  addTestAccount,
  makeStore,
} from "@amami/state";

import { SettingsView } from "./SettingsView";
import { render, screen } from "../../mocks/testUtils";

const addSecretKey = () => {
  const store = makeStore();
  store.dispatch(
    accountsActions.addSecretKey({
      pkh: "tz1secret",
      encryptedSecretKey: {
        iv: "iv",
        salt: "salt",
        data: "data",
      },
    })
  );
  return store;
};

describe("<SettingsView />", () => {
  it("hides Change Password for a Ledger-only wallet", () => {
    const store = makeStore();
    addTestAccount(store, mockLedgerAccount(0));

    render(<SettingsView />, { store });

    expect(screen.queryByText("Change Password")).not.toBeInTheDocument();
  });

  it("shows Change Password when there are local keys", () => {
    render(<SettingsView />, { store: addSecretKey() });

    expect(screen.getByText("Change Password")).toBeInTheDocument();
  });
});
