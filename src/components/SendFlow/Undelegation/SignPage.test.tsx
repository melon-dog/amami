import { makeAccountOperations, mockImplicitAccount, mockMnemonicAccount } from "@amami/core";
import { type AmamiStore, addTestAccount, makeStore } from "@amami/state";
import { executeParams } from "@amami/test-utils";
import { TEZ } from "@amami/tezos";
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
        type: "undelegation",
        sender: sender.address,
      },
    ]),
    estimates: [
      executeParams({
        fee: 1234567,
      }),
    ],
  };

  describe("fee", () => {
    it("displays the fee in tez", async () => {
      const props: SignPageProps = {
        operations,
        mode: "single",
        data: undefined,
      };
      render(fixture(props), { store });

      await waitFor(() => expect(screen.getByTestId("fee")).toHaveTextContent(`1.234567 ${TEZ}`));
    });
  });
});
