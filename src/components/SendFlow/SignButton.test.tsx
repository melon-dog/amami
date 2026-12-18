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

vi.mock("@amami/state", async () => ({
  ...(await vi.importActual("@amami/state")),
  useGetSecretKey: vi.fn(),
  useGetKeyringSecretKey: vi.fn(),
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

  beforeEach(() => {
    vi.mocked(useGetSecretKey).mockReturnValue(() => Promise.resolve("secretKey"));
    vi.mocked(useGetKeyringSecretKey).mockReturnValue(
      () => Promise.resolve("selectedSecret")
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
  it("signs with the selected keyring key and passes stateful config to the toolkit", async () => {
    const onSubmit = vi.fn();
    const getKeyringSecretKey = vi.fn().mockResolvedValue("selectedSecret");
    vi.mocked(useGetKeyringSecretKey).mockReturnValue(getKeyringSecretKey);
    const statefulAccount = {
      ...mockMnemonicAccount(0),
      keyring: {
        keys: [
          { name: "default", scheme: "ed25519" as const, publicKey: account.pk },
          { name: "pq", scheme: "ml-dsa-44" as const, publicKey: "mdpk-pq" },
          {
            name: "rescue_key",
            scheme: "slh-dsa-sha2-128s" as const,
            publicKey: "SLpk-rescue",
          },
        ],
      },
    };
    vi.mocked(makeToolkit).mockResolvedValue({
      signer: { publicKey: vi.fn().mockResolvedValue("mdpk-pq") },
    } as any);

    render(
      <OuterForm>
        <SignButton signer={statefulAccount} onSubmit={onSubmit} />
      </OuterForm>,
      { store }
    );

    const user = userEvent.setup();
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
          keyPublicKey: "mdpk-pq",
        }),
      })
    );
  });

});
