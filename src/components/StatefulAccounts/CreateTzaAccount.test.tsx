import { type AmamiStore, makeStore } from "@amami/state";

import { CreateTzaAccount } from "./CreateTzaAccount";
import {
  act,
  render,
  screen,
  userEvent,
  waitFor,
} from "../../mocks/testUtils";

vi.mock("@amami/tezos", async () => ({
  ...(await vi.importActual("@amami/tezos")),
  submitInitAccountOperation: vi.fn().mockResolvedValue({ opHash: "ooTza" }),
}));

import { submitInitAccountOperation } from "@amami/tezos";

const PASSWORD = "password123";

let store: AmamiStore;

beforeEach(() => {
  store = makeStore();
  vi.mocked(submitInitAccountOperation).mockClear();
});

describe("<CreateTzaAccount />", () => {
  it("generates material, initializes the tza account and saves encrypted secrets", async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(<CreateTzaAccount onClose={onClose} />, { store });

    await act(() => user.click(screen.getByTestId("generate-tza-material")));

    const addressElement = await screen.findByTestId("tza-address");
    expect(addressElement).toHaveTextContent(/^tza/);
    expect(screen.queryByTestId("tza-origin-address")).not.toBeInTheDocument();
    expect(screen.getByTestId("tza-key-default")).toHaveTextContent("ml-dsa-44");
    expect(screen.getByTestId("tza-key-rescue_key")).toHaveTextContent(
      "slh-dsa-sha2-128s"
    );
    expect(screen.queryByTestId("tza-key-pq")).not.toBeInTheDocument();

    await act(() => user.type(screen.getByTestId("password"), PASSWORD));
    await act(() => user.tab());
    await waitFor(() =>
      expect(screen.getByTestId("initialize-tza-account")).toBeEnabled()
    );
    await act(() => user.click(screen.getByTestId("initialize-tza-account")));

    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
    expect(submitInitAccountOperation).toHaveBeenCalledWith(
      expect.objectContaining({
        keys: expect.arrayContaining([
          expect.objectContaining({ name: "default", scheme: "ml-dsa-44" }),
          expect.objectContaining({
            name: "rescue_key",
            scheme: "slh-dsa-sha2-128s",
          }),
        ]),
      })
    );
    const state = store.getState().accounts;
    expect(state.items).toHaveLength(1);
    const account = state.items[0];
    expect(account.address.pkh.startsWith("tza")).toBe(true);
    expect(account.keyring?.keys.map(key => key.name)).toEqual([
      "default",
      "rescue_key",
    ]);
    expect(state.secretKeys[account.address.pkh]).toBeDefined();
    expect(state.keyringSecretKeys[account.address.pkh]!.rescue_key).toBeDefined();
  });
});
