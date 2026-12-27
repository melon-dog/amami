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

beforeEach(() => mockLocalStorage());
