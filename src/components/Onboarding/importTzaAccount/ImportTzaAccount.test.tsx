import { type ViennaGeneratedKey } from "@amami/state";
import { mnemonic1 } from "@amami/test-utils";

const scanMock = vi.hoisted(() => vi.fn());

vi.mock("./useScanTzaAccounts", () => ({
  TZA_IMPORT_SCAN: 10,
  useScanTzaAccounts: () => scanMock,
}));

import { ImportTzaAccount } from "./ImportTzaAccount";
import { act, render, screen, userEvent } from "../../../mocks/testUtils";

const account = { mnemonic: mnemonic1, label: "Address" };
const keys: ViennaGeneratedKey[] = [];
const found = [
  {
    address: "tzaaDNZGhmLtn6L9vjPTWyLzQGTyLWrzxNik",
    salt: "aabb",
    keys,
    accountIndex: 0,
    derivationPath: "44'/1729'/0'/0'",
    derivationPathTemplate: "44'/1729'/?'/0'",
    pending: true,
  },
  {
    address: "tzaMVbUR6iZaW1ygHvfVX6enow3JzZfYf4wR",
    salt: "ccdd",
    keys,
    accountIndex: 1,
    derivationPath: "44'/1729'/1'/0'",
    derivationPathTemplate: "44'/1729'/?'/0'",
    pending: false,
  },
];

const goToStepMock = vi.fn();

beforeEach(() => {
  scanMock.mockReset();
  goToStepMock.mockClear();
});

describe("<ImportTzaAccount />", () => {
  it("imports every found tza account", async () => {
    const user = userEvent.setup();
    scanMock.mockImplementation(async ({ onProgress }: any) => {
      onProgress?.(10);
      return found;
    });
    render(<ImportTzaAccount account={account} goToStep={goToStepMock} />);

    const continueButton = await screen.findByTestId("import-tza-continue");
    expect(screen.getByText(found[0].address)).toBeInTheDocument();
    await act(() => user.click(continueButton));

    expect(goToStepMock).toHaveBeenCalledWith(
      expect.objectContaining({
        type: "masterPassword",
        account: expect.objectContaining({
          type: "import_tza",
          mnemonic: mnemonic1,
          accounts: [
            expect.objectContaining({
              address: found[0].address,
              label: "Address 1",
              pending: true,
            }),
            expect.objectContaining({
              address: found[1].address,
              label: "Address 2",
              pending: false,
            }),
          ],
        }),
      })
    );
  });

  it("reports when no tza account is found", async () => {
    scanMock.mockResolvedValue([]);
    render(<ImportTzaAccount account={account} goToStep={goToStepMock} />);

    expect(await screen.findByTestId("import-tza-empty")).toBeInTheDocument();
    expect(screen.queryByTestId("import-tza-continue")).not.toBeInTheDocument();
  });
});
