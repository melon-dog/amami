import { mockToast } from "@amami/state";
import { mockLocalStorage } from "@amami/test-utils";

beforeEach(() => {
  mockLocalStorage();
});

vi.mock("@amami/utils", async () => ({
  ...(await vi.importActual("@amami/utils")),
  useCustomToast: () => mockToast,
}));

vi.mock("@walletconnect/core", async () => ({
  Core: vi.fn().mockImplementation(config => ({
    projectId: config.projectId,
  })),
}));
vi.mock("@reown/walletkit", async () => ({
  WalletKit: vi.fn(),
}));
vi.mock("@walletconnect/utils", async () => ({
  WalletConnect: vi.fn(),
}));
