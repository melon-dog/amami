import { makeAccountOperations, mockImplicitAccount, mockMnemonicAccount, mockMultisigAccount } from "@amami/core";
import { type AmamiStore, addTestAccount, assetsActions, makeStore } from "@amami/state";
import { executeParams } from "@amami/test-utils";
import { TEZ } from "@amami/tezos";
import { Dialog, Portal } from "@amami/components";

import { SignPage } from "./SignPage";
import { truncateHash } from "../../HashText";
import { render, screen, waitFor } from "../../../mocks/testUtils";
import { type SignPageProps } from "../utils";

const fixture = (props: SignPageProps) => (
  <Dialog.Root
    onOpenChange={e => {
      if (!e.open) {
      }
    }}
    open={true}
  >
    <Portal>
      <SignPage {...props} />
    </Portal>
  </Dialog.Root>
);

let store: AmamiStore;

beforeEach(() => {
  store = makeStore();
  addTestAccount(store, mockMnemonicAccount(0));
});

describe("<SignPage />", () => {
  const sender = mockImplicitAccount(0);
  const operations = {
    ...makeAccountOperations(sender, mockImplicitAccount(0), [
      {
        type: "delegation",
        sender: sender.address,
        recipient: mockImplicitAccount(1).address,
      },
    ]),
    estimates: [executeParams({ fee: 1234567 })],
  };

  it("displays the fee in tez", async () => {
    const props: SignPageProps = {
      operations,
      mode: "single",
      data: undefined,
    };
    render(fixture(props), { store });

    await waitFor(() => expect(screen.getByTestId("fee")).toHaveTextContent(`1.234567 ${TEZ}`));
  });

  it("displays address tile for baker", async () => {
    const baker = mockImplicitAccount(1);

    store.dispatch(
      assetsActions.updateBakers([
        { address: baker.address.pkh, name: "baker1", stakingBalance: 1 },
      ])
    );

    const props: SignPageProps = {
      operations,
      mode: "single",
      data: undefined,
    };
    render(fixture(props), { store });

    await waitFor(() =>
      expect(screen.getAllByTestId("address-tile")[1]).toHaveTextContent("baker1")
    );
  });

  it("shows the multisig as From and the proposer as Signer", async () => {
    const multisig = mockMultisigAccount(1);
    const signer = mockMnemonicAccount(0);
    const proposal = {
      ...makeAccountOperations(multisig, signer, [
        {
          type: "delegation",
          sender: multisig.address,
          recipient: mockImplicitAccount(1).address,
        },
      ]),
      estimates: [executeParams()],
    };

    render(
      fixture({ operations: proposal, mode: "single", data: undefined }),
      { store }
    );

    const addressTiles = screen.getAllByTestId("address-tile");
    expect(addressTiles[0]).toHaveTextContent(truncateHash(multisig.address.pkh));
    expect(screen.getByText("Signer")).toBeInTheDocument();
    expect(addressTiles[1]).toHaveTextContent(signer.label);
    expect(screen.getByTestId("network")).toHaveTextContent("Mainnet");
  });
});
