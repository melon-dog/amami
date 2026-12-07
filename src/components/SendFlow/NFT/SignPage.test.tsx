import {
  type NFTBalance,
  makeAccountOperations,
  mockImplicitAccount,
  mockMnemonicAccount,
  mockNFTBalance,
} from "@amami/core";
import { type AmamiStore, addTestAccount, makeStore } from "@amami/state";
import { executeParams } from "@amami/test-utils";
import { TEZ, parseContractPkh } from "@amami/tezos";
import { Dialog, Portal } from "@amami/components";

import { SignPage } from "./SignPage";
import { render, screen, waitFor } from "../../../mocks/testUtils";
import { type SignPageProps } from "../utils";

const fixture = (props: SignPageProps<{ nft: NFTBalance }>) => (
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
        type: "fa2",
        amount: "1",
        sender: sender.address,
        recipient: mockImplicitAccount(1).address,
        contract: parseContractPkh(mockNFTBalance(1).contract),
        tokenId: mockNFTBalance(1).tokenId,
      },
    ]),
    estimates: [executeParams({ fee: 1234567 })],
  };

  describe("fee", () => {
    it("displays the fee in tez", async () => {
      const props: SignPageProps<{ nft: NFTBalance }> = {
        operations,
        mode: "single",
        data: { nft: mockNFTBalance(1) },
      };
      render(fixture(props), { store });

      await waitFor(() => expect(screen.getByTestId("fee")).toHaveTextContent(`1.234567 ${TEZ}`));
    });
  });

  describe("nft", () => {
    it("displays the correct name", async () => {
      const props: SignPageProps<{ nft: NFTBalance }> = {
        operations,
        mode: "single",
        data: { nft: mockNFTBalance(1) },
      };
      render(fixture(props), { store });

      await waitFor(() =>
        expect(screen.getByTestId("nft-name")).toHaveTextContent(
          mockNFTBalance(1).metadata.name as string
        )
      );
    });

    it("displays the correct balance", async () => {
      const props: SignPageProps<{ nft: NFTBalance }> = {
        operations,
        mode: "single",
        data: { nft: mockNFTBalance(1) },
      };
      render(fixture(props), { store });
      await waitFor(() =>
        expect(screen.getByTestId("nft-owned")).toHaveTextContent(mockNFTBalance(1).balance)
      );
    });
  });
});
