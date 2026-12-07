import { mockLocalStorage } from "@amami/test-utils";

import { mockToast } from "./testUtils";

vi.mock("@amami/utils", async () => ({
  ...(await vi.importActual("@amami/utils")),
  useCustomToast: () => mockToast,
}));

vi.mock("./beacon/WalletClient", async () => ({
  WalletClient: {
    getPeers: vi.fn(),
    removePeer: vi.fn(),
  },
}));

vi.mock("@walletconnect/core", async () => ({
  Core: vi.fn().mockImplementation(config => ({
    projectId: config.projectId,
  })),
}));

vi.mock("@reown/walletkit", async () => {
  const mockOn = vi.fn();
  const mockOff = vi.fn();

  const mockWalletKit = {
    init: vi.fn().mockResolvedValue({
      core: {},
      metadata: {
        name: "Amami Wallet",
        description: "Amami Wallet with WalletConnect",
        url: "https://amami.jtez.xyz",
        icons: ["https://amami.jtez.xyz/favicon-32.png"],
      },
      on: mockOn,
      off: mockOff,
    }),
  };
  return {
    WalletKit: mockWalletKit,
  };
});

beforeEach(() => mockLocalStorage());
