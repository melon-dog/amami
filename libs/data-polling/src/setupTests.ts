import { mockToast } from "@amami/state";
import { mockLocalStorage } from "@amami/test-utils";

beforeEach(() => {
  mockLocalStorage();
});

vi.mock("@amami/utils", async () => ({
  ...(await vi.importActual("@amami/utils")),
  useCustomToast: () => mockToast,
}));
