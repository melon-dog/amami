import { makeStore, networksActions } from "@amami/state";
import { GHOSTNET } from "@amami/tezos";

import { withSideMenu } from "./withSideMenu";
import { render, screen } from "../mocks/testUtils";

describe("withSideMenu", () => {
  it("renders the side menu", () => {
    render(withSideMenu(<></>));

    expect(screen.getByTestId(/^side-navbar/)).toBeVisible();
  });

  it("renders children", () => {
    render(withSideMenu(<div>some text</div>));

    expect(screen.getByText("some text")).toBeVisible();
  });

  it("renders the green gradient on mainnet", () => {
    render(withSideMenu(<></>));

    expect(screen.getByTestId("side-menu-content").getAttribute("style")).toContain(
      "var(--color-content-glow)"
    );
  });

  it("renders the purple gradient on other networks", () => {
    const store = makeStore();
    store.dispatch(networksActions.setCurrent(GHOSTNET));

    render(withSideMenu(<></>), { store });

    expect(screen.getByTestId("side-menu-content").getAttribute("style")).toContain(
      "var(--color-network-glow)"
    );
  });
});
