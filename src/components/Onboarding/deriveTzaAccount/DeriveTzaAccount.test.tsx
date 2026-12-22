const material = {
  address: "tzaaDNZGhmLtn6L9vjPTWyLzQGTyLWrzxNik",
  salt: "aabb",
  keys: [
    {
      name: "default",
      scheme: "ml-dsa-44",
      publicKey: "mdpk1",
      secretKey: "mdsk1",
    },
    {
      name: "rescue_key",
      scheme: "slh-dsa-sha2-128s",
      publicKey: "SLpk1",
      secretKey: "SLsk1",
    },
  ],
  accountIndex: 0,
  derivationPath: "44'/1729'/0'/0'",
  derivationPathTemplate: "44'/1729'/?'/0'",
};

vi.mock("../../StatefulAccounts/useDeriveTzaAccountMaterial", () => ({
  useDeriveTzaAccountMaterial: () => vi.fn().mockReturnValue(material),
}));

import { DeriveTzaAccount } from "./DeriveTzaAccount";
import { act, render, screen, userEvent } from "../../../mocks/testUtils";

const goToStepMock = vi.fn();
const account = { mnemonic: "test mnemonic", label: "Address 1" };

beforeEach(() => {
  goToStepMock.mockClear();
});

describe("<DeriveTzaAccount />", () => {
  it("paints the loading state before the keygen runs", () => {
    render(<DeriveTzaAccount account={account} goToStep={goToStepMock} />);

    expect(screen.getByTestId("derive-tza-loading")).toBeInTheDocument();
  });

  it("shows the derived keyring and continues to the master password", async () => {
    const user = userEvent.setup();
    render(<DeriveTzaAccount account={account} goToStep={goToStepMock} />);

    expect(await screen.findByTestId("derive-tza-address")).toHaveTextContent(
      material.address
    );
    expect(screen.getByTestId("derive-tza-key-default")).toBeInTheDocument();
    expect(screen.getByTestId("derive-tza-key-rescue_key")).toBeInTheDocument();

    await act(() => user.click(screen.getByTestId("derive-tza-continue")));

    expect(goToStepMock).toHaveBeenCalledWith({
      type: "masterPassword",
      account: {
        type: "generated_tza",
        mnemonic: account.mnemonic,
        label: account.label,
        keys: material.keys,
        salt: material.salt,
        accountIndex: material.accountIndex,
        derivationPath: material.derivationPath,
        derivationPathTemplate: material.derivationPathTemplate,
        seedFingerPrint: expect.any(String),
      },
    });
  });
});
