import { WalletClient, mockToast } from "@amami/state";
import { PAIRING_REQUEST_PAYLOAD } from "@amami/test-utils";

import { ConnectDAppSection } from "./ConnectDAppSection";
import { act, render, screen, userEvent, waitFor } from "../../mocks/testUtils";

beforeEach(() => {
  vi.spyOn(WalletClient, "addPeer").mockResolvedValue();
  vi.spyOn(WalletClient, "getPeers").mockResolvedValue([]);
});

const clickConnect = async (
  readClipboard: () => Promise<string> = async () => PAIRING_REQUEST_PAYLOAD
) => {
  const user = userEvent.setup();
  vi.spyOn(navigator.clipboard, "readText").mockImplementation(readClipboard);
  render(<ConnectDAppSection />);

  await act(() => user.click(screen.getByText("Connect with Copied Pairing Request")));
};

describe("<ConnectDAppSection />", () => {
  it("connects with the copied pairing request and shows a success toast", async () => {
    await clickConnect();

    await waitFor(() =>
      expect(mockToast).toHaveBeenCalledWith(
        expect.objectContaining({
          description: "Approve the permission request from objkt.com to choose your account and network.",
          status: "success",
          title: "Pairing request accepted",
        })
      )
    );
  });

  it("shows an error when the clipboard is empty", async () => {
    await clickConnect(async () => "");

    await waitFor(() =>
      expect(mockToast).toHaveBeenCalledWith(
        expect.objectContaining({
          status: "error",
          title: "Clipboard is empty",
        })
      )
    );
    expect(WalletClient.addPeer).not.toHaveBeenCalled();
  });

  it("shows an error when the clipboard cannot be read", async () => {
    await clickConnect(async () => {
      throw new Error("denied");
    });

    await waitFor(() =>
      expect(mockToast).toHaveBeenCalledWith(
        expect.objectContaining({
          status: "error",
          title: "Couldn't read the clipboard",
        })
      )
    );
    expect(WalletClient.addPeer).not.toHaveBeenCalled();
  });

  it("shows an error for an invalid pairing request", async () => {
    await clickConnect(async () => "not a pairing request");

    await waitFor(() =>
      expect(mockToast).toHaveBeenCalledWith(
        expect.objectContaining({
          status: "error",
          title: "Invalid pairing request",
        })
      )
    );
    expect(WalletClient.addPeer).not.toHaveBeenCalled();
  });
});
