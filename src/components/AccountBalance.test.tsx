import { rawAccountFixture } from "@amami/core";
import { assetsActions, makeStore } from "@amami/state";
import { mockImplicitAddress } from "@amami/tezos";

import { AccountBalance } from "./AccountBalance";
import { render, screen } from "../mocks/testUtils";

describe("<AccountBalance />", () => {
  it("renders nothing if there is no balance for an account", () => {
    render(<AccountBalance address={mockImplicitAddress(0).pkh} />);
    expect(screen.queryByTestId("account-balance")).not.toBeInTheDocument();
  });

  it("renders the balance for an account", () => {
    const store = makeStore();
    store.dispatch(
      assetsActions.updateAccountStates([
        rawAccountFixture({ balance: 1234567 }),
        rawAccountFixture({ address: mockImplicitAddress(1).pkh, balance: 9234567 }),
      ])
    );
    render(<AccountBalance address={mockImplicitAddress(0).pkh} />, { store });
    expect(screen.getByTestId("account-balance")).toHaveTextContent("1.234567");
    expect(screen.getByTestId("pretty-number")).toHaveClass("font-mono");
  });

  it("keeps the provided className", () => {
    const store = makeStore();
    store.dispatch(assetsActions.updateAccountStates([rawAccountFixture({ balance: 1234567 })]));
    render(<AccountBalance className="ms-4" address={mockImplicitAddress(0).pkh} />, { store });
    expect(screen.getByTestId("account-balance")).toHaveClass("ms-4", "text-end");
  });

  it("truncates the balance to the requested decimals", () => {
    const store = makeStore();
    store.dispatch(assetsActions.updateAccountStates([rawAccountFixture({ balance: 1999999 })]));
    render(<AccountBalance address={mockImplicitAddress(0).pkh} balanceDecimals={2} />, {
      store,
    });
    expect(screen.getByTestId("account-balance")).toHaveTextContent("1.99 ꜩ");
  });
});
