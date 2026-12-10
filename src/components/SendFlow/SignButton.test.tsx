import { mockMnemonicAccount } from "@amami/core";
import {
  type AmamiStore,
  makeStore,
  mockToast,
  useGetSecretKey,
} from "@amami/state";
import { SIGNER_MISMATCH_ERROR, makeToolkit } from "@amami/tezos";

import { type PropsWithChildren, useEffect } from "react";
import { FormProvider, useForm } from "react-hook-form";

import { SignButton } from "./SignButton";
import { act, render, screen, userEvent, waitFor } from "../../mocks/testUtils";

vi.mock("@amami/state", async () => ({
  ...(await vi.importActual("@amami/state")),
  useGetSecretKey: vi.fn(),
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
});
