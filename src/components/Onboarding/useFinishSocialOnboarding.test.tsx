import { mnemonic1 } from "@amami/test-utils";
import { defaultDerivationPathTemplate } from "@amami/tezos";

import { useFinishSocialOnboarding } from "./useFinishSocialOnboarding";
import { act, renderHook } from "../../mocks/testUtils";

const { restoreSocialAccountMock, toastMock } = vi.hoisted(() => ({
  restoreSocialAccountMock: vi.fn(),
  toastMock: vi.fn(),
}));

vi.mock("@amami/state", async importOriginal => {
  const actual = (await importOriginal()) as any;

  return {
    ...actual,
    useAsyncActionHandler: () => ({
      isLoading: false,
      handleAsyncAction: (fn: () => Promise<unknown>) => fn(),
    }),
    useRestoreSocialAccount: () => restoreSocialAccountMock,
  };
});

vi.mock("../../hooks/useToast", () => ({
  useToast: () => toastMock,
}));

const social = {
  provider: "google" as const,
  socialId: "google-user-id",
  socialPassphrase: "alpha bravo charlie delta echo foxtrot golf hotel",
  label: "user@example.com",
};
const account = { type: "mnemonic" as const, mnemonic: mnemonic1, social };

describe("useFinishSocialOnboarding", () => {
  beforeEach(() => {
    restoreSocialAccountMock.mockReset();
    toastMock.mockReset();
  });

  it("creates the account directly when the master password was validated", async () => {
    restoreSocialAccountMock.mockResolvedValue([]);
    const goToStep = vi.fn();
    const closeModal = vi.fn();
    const { result } = renderHook(() =>
      useFinishSocialOnboarding({
        validatedMasterPassword: { current: "master-password" },
        goToStep,
        closeModal,
      })
    );

    await act(() => result.current.handleSocialSeedRecorded(account));

    expect(restoreSocialAccountMock).toHaveBeenCalledWith({
      mnemonic: mnemonic1,
      password: "master-password",
      label: social.label,
      provider: social.provider,
      socialId: social.socialId,
      passphrase: social.socialPassphrase,
    });
    expect(toastMock).toHaveBeenCalledWith({
      description: "Account successfully created!",
      status: "success",
    });
    expect(closeModal).toHaveBeenCalled();
    expect(goToStep).not.toHaveBeenCalled();
  });

  it("goes to the master password step when it was not validated", async () => {
    const goToStep = vi.fn();
    const closeModal = vi.fn();
    const { result } = renderHook(() =>
      useFinishSocialOnboarding({
        validatedMasterPassword: { current: undefined },
        goToStep,
        closeModal,
      })
    );

    await act(() => result.current.handleSocialSeedRecorded(account));

    expect(goToStep).toHaveBeenCalledWith({
      type: "masterPassword",
      account: {
        type: "mnemonic",
        mnemonic: mnemonic1,
        label: social.label,
        derivationPathTemplate: defaultDerivationPathTemplate,
        social,
      },
    });
    expect(restoreSocialAccountMock).not.toHaveBeenCalled();
    expect(closeModal).not.toHaveBeenCalled();
  });
});
