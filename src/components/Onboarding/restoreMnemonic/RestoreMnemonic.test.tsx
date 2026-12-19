import { selectRandomElements } from "@amami/core";
import { mockToast } from "@amami/state";
import {
  mnemonic1,
  shiftedChecksumMnemonic,
  shiftedChecksumSecretKey,
} from "@amami/test-utils";

import { truncateHash } from "../../HashText";
import { RestoreMnemonic } from "./RestoreMnemonic";
import { act, render, screen, userEvent, waitFor } from "../../../mocks/testUtils";

const goToStepMock = vi.fn();

vi.mock("@amami/core", async () => ({
  ...(await vi.importActual("@amami/core")),
  selectRandomElements: vi.fn(),
}));
const selectRandomElementsMock = vi.mocked(selectRandomElements);

const fixture = () => <RestoreMnemonic goToStep={goToStepMock} />;

const typeMnemonic = async (user: ReturnType<typeof userEvent.setup>, mnemonic: string) => {
  const words = mnemonic.split(" ");
  const inputFields = screen.getAllByTestId("mnemonic-input");
  for (const [index, input] of inputFields.entries()) {
    await act(() => user.type(input, words[index]));
  }
  await act(() => user.tab());
};

describe("<RestoreMnemonic />", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    const splitted = mnemonic1.split(" ").map((value, index) => ({ index, value }));
    selectRandomElementsMock.mockReturnValue(splitted.slice(0, 5));
  });

  describe("default", () => {
    it("disables continue button when empty", () => {
      render(fixture());

      expect(screen.getByRole("button", { name: "Continue" })).toBeDisabled();
    });

    it("selects 24 words by default", () => {
      render(fixture());

      expect(screen.getByRole("combobox")).toHaveValue("24");
    });
  });

  describe("Form validation", () => {
    it("displays error is when wrong mnemonic is entered", async () => {
      const user = userEvent.setup();
      render(fixture());

      const confirmBtn = screen.getByRole("button", { name: "Continue" });
      const inputFields = screen.getAllByTestId("mnemonic-input");

      for (const input of inputFields) {
        await act(() => user.type(input, "test"));
      }

      await act(() => user.tab());
      await waitFor(() => expect(confirmBtn).toBeEnabled());
      await act(() => user.click(confirmBtn));

      expect(mockToast).toHaveBeenCalledWith({
        description: "Invalid Mnemonic",
        status: "error",
        isClosable: true,
      });
    });

    it("displays error when the number of mnemonic is wrong", async () => {
      const user = userEvent.setup();
      render(fixture());

      await act(() => user.click(screen.getAllByTestId("mnemonic-input")[0]));
      await act(() => user.paste("test test"));

      expect(mockToast).toHaveBeenCalledWith({
        description: "the mnemonic must be 12, 15, 18, 24 words long",
        status: "error",
        isClosable: true,
      });
    });

    it("goes to 'Name account' step after clicking confirmation btn", async () => {
      const user = userEvent.setup();
      render(fixture());

      const confirmBtn = screen.getByRole("button", { name: "Continue" });
      const splitted = mnemonic1.split(" ");
      const inputFields = screen.getAllByTestId("mnemonic-input");

      for (const [i, input] of inputFields.entries()) {
        await act(() => user.type(input, splitted[i]));
      }

      await act(() => user.tab());
      await waitFor(() => expect(confirmBtn).toBeEnabled());

      await act(() => user.click(confirmBtn));

      expect(goToStepMock).toHaveBeenCalledWith({
        type: "nameAccount",
        account: {
          type: "mnemonic",
          mnemonic: mnemonic1,
        },
      });
    });

    it("shows a confirmation notice for a special recovery phrase", async () => {
      const user = userEvent.setup();
      render(fixture());

      await typeMnemonic(user, shiftedChecksumMnemonic);

      const confirmBtn = screen.getByRole("button", { name: "Continue" });
      await waitFor(() => expect(confirmBtn).toBeEnabled());
      await act(() => user.click(confirmBtn));

      expect(await screen.findByText("Special Recovery Phrase Detected")).toBeInTheDocument();
      expect(
        screen.getByText(truncateHash("tz2XP1sHKe9YjpfQTt7oWcMgyxN8RkMURnHE"))
      ).toBeInTheDocument();
      expect(
        screen.getByText(
          "Only continue if this phrase comes from a wallet you control. Never use a phrase someone sent you."
        )
      ).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Import key account" })).toBeDisabled();
      expect(goToStepMock).not.toHaveBeenCalled();
    });

    it("imports a key account after confirming a special recovery phrase", async () => {
      const user = userEvent.setup();
      render(fixture());

      await typeMnemonic(user, shiftedChecksumMnemonic);

      const confirmBtn = screen.getByRole("button", { name: "Continue" });
      await waitFor(() => expect(confirmBtn).toBeEnabled());
      await act(() => user.click(confirmBtn));

      await act(() => user.click(screen.getByRole("checkbox")));
      expect(screen.getByRole("button", { name: "Import key account" })).toBeEnabled();

      await act(() => user.click(screen.getByRole("button", { name: "Import key account" })));

      expect(goToStepMock).toHaveBeenCalledWith({
        type: "nameAccount",
        account: { type: "secret_key", secretKey: shiftedChecksumSecretKey },
      });
    });

    it("returns to the form when going back from the special recovery phrase notice", async () => {
      const user = userEvent.setup();
      render(fixture());

      await typeMnemonic(user, shiftedChecksumMnemonic);

      const confirmBtn = screen.getByRole("button", { name: "Continue" });
      await waitFor(() => expect(confirmBtn).toBeEnabled());
      await act(() => user.click(confirmBtn));

      await act(() => user.click(screen.getByRole("button", { name: "Back" })));

      expect(screen.queryByText("Special Recovery Phrase Detected")).not.toBeInTheDocument();
      expect(screen.getAllByTestId("mnemonic-input")[0]).toHaveValue(
        shiftedChecksumMnemonic.split(" ")[0]
      );
      expect(screen.getAllByTestId("mnemonic-input")[23]).toHaveValue(
        shiftedChecksumMnemonic.split(" ")[23]
      );
    });
  });
});
