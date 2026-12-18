import { type AmamiStore, makeStore, networksActions } from "@amami/state";
import { QUANTUMNET } from "@amami/tezos";

import { ConnectOrCreate } from "./ConnectOrCreate";
import { act, render, screen, userEvent } from "../../../mocks/testUtils";

const goToStepMock = vi.fn();

const fixture = () => <ConnectOrCreate goToStep={goToStepMock} />;

let store: AmamiStore;

beforeEach(() => {
  store = makeStore();
  goToStepMock.mockClear();
});

describe("<ConnectOrCreate />", () => {
  test("renders the title and subtitle", () => {
    render(fixture(), { store });

    expect(screen.getByRole("heading", { name: "Add Account" })).toBeInTheDocument();
    expect(
      screen.getByText("Create a new wallet, import an existing one, or generate a tz4 address.")
    ).toBeInTheDocument();
  });

  test("Create new Account", async () => {
    const user = userEvent.setup();
    render(fixture(), { store });

    const confirmBtn = screen.getByRole("button", {
      name: "Create a new Account",
    });
    await act(() => user.click(confirmBtn));

    expect(goToStepMock).toHaveBeenCalledTimes(1);
    expect(goToStepMock).toHaveBeenCalledWith({ type: "notice" });
  });

  test("I already have a wallet", async () => {
    const user = userEvent.setup();
    render(fixture(), { store });

    const confirmBtn = screen.getByRole("button", {
      name: "I already have a wallet",
    });
    await act(() => user.click(confirmBtn));

    expect(goToStepMock).toHaveBeenCalledTimes(1);
    expect(goToStepMock).toHaveBeenCalledWith({ type: "connectOptions" });
  });

  test("Generate tz4 address", async () => {
    const user = userEvent.setup();
    render(fixture(), { store });

    const generateBtn = screen.getByRole("button", {
      name: "Generate tz4 address",
    });
    await act(() => user.click(generateBtn));

    expect(goToStepMock).toHaveBeenCalledTimes(1);
    expect(goToStepMock).toHaveBeenCalledWith({
      type: "nameAccount",
      account: { type: "generated_tz4" },
    });
  });
  test("Create tza account (Experimental) is offered on experimental networks", async () => {
    const user = userEvent.setup();
    store.dispatch(networksActions.setCurrent(QUANTUMNET));
    render(fixture(), { store });

    const createButton = screen.getByTestId("create-tza-account-button");
    await act(() => user.click(createButton));

    expect(goToStepMock).toHaveBeenCalledWith({ type: "createTzaAccount" });
  });

  test("does not offer the tza account flow on standard networks", () => {
    render(fixture(), { store });
    expect(
      screen.queryByTestId("create-tza-account-button")
    ).not.toBeInTheDocument();
  });

});
