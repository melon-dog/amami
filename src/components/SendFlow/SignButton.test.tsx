import { mockMnemonicAccount } from "@amami/core";
import {
  type AmamiStore,
  makeStore,
  mockToast,
  useGetKeyringSecretKey,
  useGetSecretKey,
} from "@amami/state";
import { SHADOWNET, SIGNER_MISMATCH_ERROR, makeToolkit } from "@amami/tezos";

import { type PropsWithChildren, useEffect } from "react";
import { Dialog, Portal } from "@amami/components";
import { FormProvider, useForm } from "react-hook-form";

import { SignButton } from "./SignButton";
import { act, fireEvent, render, screen, userEvent, waitFor } from "../../mocks/testUtils";

const syncAccountKeyringMock = vi.hoisted(() => vi.fn());
vi.mock("@amami/state", async () => ({
  ...(await vi.importActual("@amami/state")),
  useGetSecretKey: vi.fn(),
  useGetKeyringSecretKey: vi.fn(),
  useSyncAccountKeyring: () => syncAccountKeyringMock,
}));

vi.mock("@amami/tezos", async () => ({
  ...(await vi.importActual("@amami/tezos")),
  makeToolkit: vi.fn(),
}));

const OuterForm = ({ children }: PropsWithChildren) => {
  const form = useForm({ mode: "onChange", defaultValues: { sender: "sender" } });

  useEffect(() => {
    void form.trigger();
  }, [form]);

  return <FormProvider {...form}>{children}</FormProvider>;
};

let store: AmamiStore;

beforeEach(() => {
  store = makeStore();
});

const sign = async () => {
  const user = userEvent.setup();

  await act(() => user.type(screen.getByLabelText("Password"), "Password"));
  await act(() => user.tab());

  const submit = screen.getByRole("button", { name: "Submit Transaction" });
  await waitFor(() => expect(submit).toBeEnabled());
  await act(() => user.click(submit));
};

describe("<SignButton />", () => {
  const account = mockMnemonicAccount(0);
  const validPublicKey =
    "edpkvGfYw3LyB1UcCahKQk4rF2tvbMUk8GFiTuMjL75uGXrpvKXhjn";

  beforeEach(() => {
    vi.mocked(useGetSecretKey).mockReturnValue(() => Promise.resolve("secretKey"));
    vi.mocked(useGetKeyringSecretKey).mockReturnValue(
      () => Promise.resolve("selectedSecret")
    );
    syncAccountKeyringMock.mockImplementation(async (account: any) =>
      account.keyring
        ? { status: "synced", keyring: account.keyring, account }
        : { status: "legacy", account }
    );
  });

  it("signs when the toolkit signer matches the account", async () => {
    const onSubmit = vi.fn();
    vi.mocked(makeToolkit).mockResolvedValue({
      signer: {
        publicKeyHash: vi.fn().mockResolvedValue(account.address.pkh),
      },
    } as any);

    render(
      <OuterForm>
        <SignButton signer={account} onSubmit={onSubmit} />
      </OuterForm>,
      { store }
    );

    await sign();

    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
  });

  it("uses the network captured when the operation was estimated", async () => {
    const onSubmit = vi.fn();
    vi.mocked(makeToolkit).mockResolvedValue({
      signer: {
        publicKeyHash: vi.fn().mockResolvedValue(account.address.pkh),
      },
    } as any);

    render(
      <OuterForm>
        <SignButton network={SHADOWNET} signer={account} onSubmit={onSubmit} />
      </OuterForm>,
      { store }
    );

    await sign();

    expect(makeToolkit).toHaveBeenCalledWith(
      expect.objectContaining({ network: SHADOWNET, type: "mnemonic" })
    );
  });

  it("does not sign when the toolkit signer belongs to another account", async () => {
    const onSubmit = vi.fn();
    vi.mocked(makeToolkit).mockResolvedValue({
      signer: {
        publicKeyHash: vi.fn().mockResolvedValue("tz1differentAccount"),
      },
    } as any);

    render(
      <OuterForm>
        <SignButton signer={account} onSubmit={onSubmit} />
      </OuterForm>,
      { store }
    );

    await sign();

    await waitFor(() =>
      expect(mockToast).toHaveBeenCalledWith(
        expect.objectContaining({ description: SIGNER_MISMATCH_ERROR })
      )
    );
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("blocks signing when the on-chain keyring cannot be verified", async () => {
    const onSubmit = vi.fn();
    const onSigningKeyChange = vi.fn();
    const statefulAccount = {
      ...account,
      keyring: {
        keys: [
          {
            name: "default",
            scheme: "ed25519" as const,
            publicKey: validPublicKey,
          },
          {
            name: "rescue_key",
            scheme: "slh-dsa-sha2-128s" as const,
            publicKey: validPublicKey,
          },
        ],
      },
    };
    syncAccountKeyringMock.mockRejectedValueOnce(new Error("RPC unavailable"));

    render(
      <OuterForm>
        <SignButton
          onSigningKeyChange={onSigningKeyChange}
          onSubmit={onSubmit}
          signer={statefulAccount}
        />
      </OuterForm>,
      { store }
    );

    await sign();

    await waitFor(() =>
      expect(mockToast).toHaveBeenCalledWith(
        expect.objectContaining({ status: "error" })
      )
    );
    expect(syncAccountKeyringMock).toHaveBeenCalled();
    expect(makeToolkit).not.toHaveBeenCalled();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("blocks signing and asks to re-estimate when the keyring changed on-chain", async () => {
    const onSubmit = vi.fn();
    const statefulAccount = {
      ...account,
      keyring: {
        keys: [
          {
            name: "default",
            scheme: "ed25519" as const,
            publicKey: validPublicKey,
          },
          {
            name: "rescue_key",
            scheme: "slh-dsa-sha2-128s" as const,
            publicKey: validPublicKey,
          },
        ],
      },
    };
    syncAccountKeyringMock.mockResolvedValueOnce({
      status: "synced",
      account: {
        ...statefulAccount,
        keyring: {
          keys: [
            ...statefulAccount.keyring.keys,
            {
              name: "added",
              scheme: "ed25519" as const,
              publicKey: validPublicKey,
            },
          ],
        },
      },
    });

    render(
      <OuterForm>
        <SignButton onSubmit={onSubmit} signer={statefulAccount} />
      </OuterForm>,
      { store }
    );

    await sign();

    await waitFor(() =>
      expect(mockToast).toHaveBeenCalledWith(
        expect.objectContaining({
          description: expect.stringContaining("Review and estimate"),
          status: "error",
        })
      )
    );
    expect(makeToolkit).not.toHaveBeenCalled();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("blocks closing the dialog while signing", async () => {
    let resolveSubmit: (() => void) | undefined;
    const onSubmit = vi.fn(
      () =>
        new Promise<void>(resolve => {
          resolveSubmit = resolve;
        })
    );
    const onOpenChange = vi.fn();

    vi.mocked(makeToolkit).mockResolvedValue({
      signer: {
        publicKeyHash: vi.fn().mockResolvedValue(account.address.pkh),
      },
    } as any);

    render(
      <Dialog.Root onOpenChange={onOpenChange} open>
        <Portal>
          <Dialog.Positioner data-testid="signing-dialog-positioner">
            <Dialog.Content>
              <Dialog.CloseTrigger aria-label="Close" />
              <OuterForm>
                <SignButton signer={account} onSubmit={onSubmit} />
              </OuterForm>
            </Dialog.Content>
          </Dialog.Positioner>
        </Portal>
      </Dialog.Root>,
      { store }
    );

    await sign();

    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
    expect(screen.getByLabelText("Close")).toBeDisabled();

    fireEvent.click(screen.getByTestId("signing-dialog-positioner"));
    expect(onOpenChange).not.toHaveBeenCalled();

    await act(async () => resolveSubmit?.());
    await waitFor(() => expect(screen.getByLabelText("Close")).toBeEnabled());

    fireEvent.click(screen.getByLabelText("Close"));
    expect(onOpenChange).toHaveBeenCalledWith({ open: false });
  });
  it("hides the signing key selector when there is only one signable key", async () => {
    const onSubmit = vi.fn();
    vi.mocked(makeToolkit).mockResolvedValue({
      signer: { publicKey: vi.fn().mockResolvedValue(validPublicKey) },
    } as any);
    const statefulAccount = {
      ...account,
      pk: validPublicKey,
      keyring: {
        keys: [
          {
            name: "default",
            scheme: "ed25519" as const,
            publicKey: validPublicKey,
          },
          {
            name: "rescue_key",
            scheme: "slh-dsa-sha2-128s" as const,
            publicKey: validPublicKey,
          },
        ],
      },
    };
    render(
      <OuterForm>
        <SignButton onSubmit={onSubmit} signer={statefulAccount} />
      </OuterForm>,
      { store }
    );

    expect(screen.queryByTestId("vienna-key-select-input")).not.toBeInTheDocument();
    expect(screen.getByLabelText("Password")).toBeInTheDocument();
    await sign();
    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
    expect(makeToolkit).toHaveBeenCalledWith(
      expect.objectContaining({
        stateful: expect.objectContaining({ keyName: "default" }),
      })
    );
  });

  it("keeps the signing key selector under Advanced", async () => {
    const statefulAccount = {
      ...account,
      pk: validPublicKey,
      keyring: {
        keys: [
          {
            name: "default",
            scheme: "ed25519" as const,
            publicKey: validPublicKey,
          },
          {
            name: "backup",
            scheme: "ml-dsa-44" as const,
            publicKey: validPublicKey,
          },
          {
            name: "rescue_key",
            scheme: "slh-dsa-sha2-128s" as const,
            publicKey: validPublicKey,
          },
        ],
      },
    };
    render(
      <OuterForm>
        <SignButton onSubmit={vi.fn()} signer={statefulAccount} />
      </OuterForm>,
      { store }
    );

    expect(screen.queryByTestId("vienna-key-select-input")).not.toBeInTheDocument();
    expect(screen.getByTestId("vienna-key-selected-summary")).toHaveTextContent(
      "default"
    );

    const user = userEvent.setup();
    await act(() => user.click(screen.getByTestId("vienna-key-advanced-toggle")));

    expect(await screen.findByTestId("vienna-key-select-input")).toBeInTheDocument();
  });

  it("notifies the parent when the signing key changes for re-estimation", async () => {
    const onSigningKeyChange = vi.fn();
    const statefulAccount = {
      ...account,
      pk: validPublicKey,
      keyring: {
        keys: [
          {
            name: "default",
            scheme: "ed25519" as const,
            publicKey: validPublicKey,
          },
          {
            name: "backup",
            scheme: "slh-dsa-sha2-128s" as const,
            publicKey: validPublicKey,
          },
          {
            name: "rescue_key",
            scheme: "slh-dsa-sha2-128s" as const,
            publicKey: validPublicKey,
          },
        ],
      },
    };
    render(
      <OuterForm>
        <SignButton
          onSigningKeyChange={onSigningKeyChange}
          onSubmit={vi.fn()}
          signingKeyName="default"
          signer={statefulAccount}
        />
      </OuterForm>,
      { store }
    );

    const user = userEvent.setup();
    await act(() => user.click(screen.getByTestId("vienna-key-advanced-toggle")));
    await act(() => user.click(screen.getByTestId("vienna-key-select-input")));
    await act(() => user.click(screen.getByText("backup (slh-dsa-sha2-128s)")));

    expect(onSigningKeyChange).toHaveBeenCalledWith("backup");
  });

  it("signs with the selected keyring key and passes stateful config to the toolkit", async () => {
    const onSubmit = vi.fn();
    const getKeyringSecretKey = vi.fn().mockResolvedValue("selectedSecret");
    vi.mocked(useGetKeyringSecretKey).mockReturnValue(getKeyringSecretKey);
    const statefulAccount = {
      ...mockMnemonicAccount(0),
      pk: validPublicKey,
      keyring: {
        keys: [
          {
            name: "default",
            scheme: "ed25519" as const,
            publicKey: validPublicKey,
          },
          {
            name: "pq",
            scheme: "ml-dsa-44" as const,
            publicKey: validPublicKey,
          },
          {
            name: "rescue_key",
            scheme: "slh-dsa-sha2-128s" as const,
            publicKey: validPublicKey,
          },
        ],
      },
    };
    vi.mocked(makeToolkit).mockResolvedValue({
      signer: { publicKey: vi.fn().mockResolvedValue(validPublicKey) },
    } as any);

    render(
      <OuterForm>
        <SignButton signer={statefulAccount} onSubmit={onSubmit} />
      </OuterForm>,
      { store }
    );

    const user = userEvent.setup();
    await act(() => user.click(screen.getByTestId("vienna-key-advanced-toggle")));
    await act(() => user.click(screen.getByTestId("vienna-key-select-input")));
    await act(() => user.click(screen.getByText("pq (ml-dsa-44)")));
    await sign();

    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
    expect(getKeyringSecretKey).toHaveBeenCalledWith(
      statefulAccount,
      "pq",
      "Password"
    );
    expect(makeToolkit).toHaveBeenCalledWith(
      expect.objectContaining({
        type: "mnemonic",
        secretKey: "selectedSecret",
        stateful: expect.objectContaining({
          accountPkh: statefulAccount.address.pkh,
          keyName: "pq",
          scheme: "ml-dsa-44",
          keyPublicKey: validPublicKey,
        }),
      })
    );
  });

});
