import { type MnemonicAccount } from "@amami/core";
import { type Multisig, getRelevantMultisigContracts, multisigsFixture } from "@amami/multisig";
import { deriveSocialMnemonic } from "@amami/social-auth";
import {
  type AmamiStore,
  addTestAccount,
  makeStore,
  useReconstructSocialAccounts,
} from "@amami/state";
import {
  defaultDerivationPathTemplate,
  derivePublicKeyPair,
  isAccountRevealed,
  makeDerivationPath,
  mockContractAddress,
} from "@amami/tezos";

import { act, renderHook, waitFor } from "./testUtils";
import { usePollMultisigs } from "./usePollMultisigs";

vi.mock("@amami/multisig", async () => ({
  ...(await vi.importActual("@amami/multisig")),
  getRelevantMultisigContracts: vi.fn(),
}));

vi.mock("@amami/tezos", async () => ({
  ...(await vi.importActual("@amami/tezos")),
  isAccountRevealed: vi.fn(),
}));

const createSocialAccount = async (passphrase: string): Promise<MnemonicAccount> => {
  const mnemonic = await deriveSocialMnemonic({
    provider: "google",
    userId: "google-user-id",
    passphrase,
  });
  const derivationPath = makeDerivationPath(defaultDerivationPathTemplate, 0);
  const { pk, pkh } = await derivePublicKeyPair(mnemonic, derivationPath, "ed25519");

  return {
    type: "mnemonic",
    curve: "ed25519",
    pk,
    address: { type: "implicit", pkh },
    derivationPath,
    derivationPathTemplate: defaultDerivationPathTemplate,
    seedFingerPrint: "mock-fingerprint",
    label: "Google",
    isVerified: true,
    socialProvider: "google",
    socialId: "google-user-id",
  };
};

const multisigPkhs = (store: AmamiStore) =>
  store.getState().multisigs.items.map(multisig => multisig.address.pkh);

describe("usePollMultisigs", () => {
  it("fetches multisigs and updates the state", async () => {
    const store = makeStore();
    vi.mocked(getRelevantMultisigContracts).mockResolvedValue(multisigsFixture);

    renderHook(() => usePollMultisigs(), { store });

    const expected = [
      { ...multisigsFixture[0], label: "Multisig Account 0", type: "multisig" },
      { ...multisigsFixture[1], label: "Multisig Account 1", type: "multisig" },
      { ...multisigsFixture[2], label: "Multisig Account 2", type: "multisig" },
    ];

    await waitFor(() => expect(store.getState().multisigs.items).toEqual(expected));
  });

  it("shows the multisigs of the active social passphrase", async () => {
    const store = makeStore();
    vi.mocked(isAccountRevealed).mockResolvedValue(false);

    const accountA = await createSocialAccount("passphrase A");
    const accountB = await createSocialAccount("passphrase B");
    addTestAccount(store, accountA);

    const multisigA: Multisig = {
      address: mockContractAddress(0),
      threshold: 1,
      signers: [accountA.address],
      pendingOperationsBigmapId: 0,
    };
    const multisigB: Multisig = {
      address: mockContractAddress(1),
      threshold: 1,
      signers: [accountB.address],
      pendingOperationsBigmapId: 1,
    };

    vi.mocked(getRelevantMultisigContracts).mockImplementation(async accountPkhs =>
      [multisigA, multisigB].filter(multisig =>
        multisig.signers.some(signer => accountPkhs.has(signer.pkh))
      )
    );

    const { result } = renderHook(
      () => ({ poll: usePollMultisigs(), reconstruct: useReconstructSocialAccounts() }),
      { store }
    );

    await waitFor(() => expect(multisigPkhs(store)).toEqual([multisigA.address.pkh]));

    await act(() =>
      result.current.reconstruct({
        newPassphrase: "passphrase B",
        masterPassword: "master-password",
      })
    );
    await waitFor(() => expect(multisigPkhs(store)).toEqual([multisigB.address.pkh]));

    await act(() =>
      result.current.reconstruct({
        newPassphrase: "passphrase A",
        masterPassword: "master-password",
      })
    );
    await waitFor(() => expect(multisigPkhs(store)).toEqual([multisigA.address.pkh]));
  });
});
