import { mockMnemonicAccount } from "@amami/core";
import { type AmamiStore, addTestAccount, makeStore } from "@amami/state";

import { useOnboardingModal } from "./useOnboardingModal";
import { act, render, screen, userEvent } from "../../mocks/testUtils";

const { capturedGoToStep } = vi.hoisted(() => ({
  capturedGoToStep: {
    current: undefined as ((step: unknown) => void) | undefined,
  },
}));

vi.mock("./connectOrCreate/ConnectOrCreate", () => ({
  ConnectOrCreate: ({ goToStep }: { goToStep: (step: unknown) => void }) => (
    <button
      onClick={() => goToStep({ type: "notice" })}
      type="button"
    >
      Add account
    </button>
  ),
}));

vi.mock("./notice/Notice", () => ({
  Notice: ({ goToStep }: { goToStep: (step: unknown) => void }) => {
    capturedGoToStep.current = goToStep;
    return <div>Notice step</div>;
  },
}));

vi.mock("./showSeedphrase/ShowSeedphrase", () => ({
  ShowSeedphrase: () => <div>Seed step</div>,
}));

const Harness = () => {
  const { modalElement, onOpen } = useOnboardingModal();

  return (
    <>
      <button onClick={onOpen} type="button">
        Open onboarding
      </button>
      {modalElement}
    </>
  );
};

let store: AmamiStore;

beforeEach(() => {
  store = makeStore();
  capturedGoToStep.current = undefined;
  addTestAccount(store, mockMnemonicAccount(0));
});

describe("useOnboardingModal", () => {
  it("ignores step changes from a previous session after closing", async () => {
    const user = userEvent.setup();
    render(<Harness />, { store });

    await act(() => user.click(screen.getByRole("button", { name: "Open onboarding" })));
    await act(() => user.click(screen.getByRole("button", { name: "Add account" })));

    expect(screen.getByText("Notice step")).toBeInTheDocument();
    expect(capturedGoToStep.current).toBeDefined();

    await act(() => user.click(screen.getByRole("button", { name: "Close" })));
    await act(() => user.click(screen.getByRole("button", { name: "Open onboarding" })));

    expect(screen.getByRole("button", { name: "Add account" })).toBeInTheDocument();

    act(() => {
      capturedGoToStep.current?.({
        type: "showSeedphrase",
        account: { type: "mnemonic", mnemonic: "test mnemonic" },
      });
    });

    expect(screen.getByRole("button", { name: "Add account" })).toBeInTheDocument();
    expect(screen.queryByText("Seed step")).not.toBeInTheDocument();
  });
});
