import { makeAccountOperations, mockImplicitAccount, mockMnemonicAccount } from "@amami/core";
import { addTestAccount, makeStore, networksActions } from "@amami/state";
import { executeParams } from "@amami/test-utils";
import { MAINNET, SHADOWNET, TEZ, mockImplicitAddress } from "@amami/tezos";
import { Dialog, Portal } from "@amami/components";

import { SignPage } from "./SignPage";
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

describe("<SignPage />", () => {
  describe("fee", () => {
    it("displays the fee in tez", async () => {
      const store = makeStore();
      addTestAccount(store, mockMnemonicAccount(0));
      const props: SignPageProps = {
        operations: {
          ...makeAccountOperations(mockImplicitAccount(0), mockImplicitAccount(0), [
            {
              type: "tez",
              amount: "1000000",
              recipient: mockImplicitAddress(1),
            },
          ]),
          estimates: [executeParams({ fee: 1234567 })],
          network: SHADOWNET,
          chainId: "NetX",
        },
        mode: "single",
        data: undefined,
      };
      store.dispatch(networksActions.setCurrent(MAINNET));
      render(fixture(props), { store });

      await waitFor(() => expect(screen.getByTestId("fee")).toHaveTextContent(`1.234567 ${TEZ}`));
      expect(screen.getByTestId("network")).toHaveTextContent("Network: Shadownet");
    });
  });
});
