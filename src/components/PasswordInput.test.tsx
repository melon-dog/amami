import { FormProvider, useForm } from "react-hook-form";

import { PasswordInput } from "./PasswordInput";
import { act, render, renderHook, screen, userEvent, waitFor } from "../mocks/testUtils";

type FormFields = { destination: string };

const fixture = () => {
  const view = renderHook(() => useForm<FormFields>({ defaultValues: { destination: "" } }));
  return (
    <FormProvider {...view.result.current}>
      <PasswordInput inputName="password" />
    </FormProvider>
  );
};

describe("<PasswordInput/>", () => {
  it("hides password by default", () => {
    render(fixture());

    expect(screen.getByLabelText("Password")).toHaveAttribute("type", "password");
    expect(screen.getByTestId("eye-icon")).toBeInTheDocument();
  });

  it("shows password on click icon", async () => {
    const user = userEvent.setup();
    render(fixture());

    await act(() => user.click(screen.getByTestId("eye-icon")));

    expect(screen.getByLabelText("Password")).toHaveAttribute("type", "text");
    expect(screen.getByTestId("eye-slash-icon")).toBeInTheDocument();
  });

  it("shows and hide password on click icon", async () => {
    const user = userEvent.setup();
    render(fixture());

    await act(() => user.click(screen.getByTestId("eye-icon")));

    expect(screen.getByLabelText("Password")).toHaveAttribute("type", "text");

    await act(() => user.click(screen.getByTestId("eye-slash-icon")));
    expect(screen.getByLabelText("Password")).toHaveAttribute("type", "password");
  });

  it("hides the password when the input becomes disabled", async () => {
    const user = userEvent.setup();
    const view = renderHook(() =>
      useForm<FormFields>({ defaultValues: { destination: "" } })
    );
    const { rerender } = render(
      <FormProvider {...view.result.current}>
        <PasswordInput inputName="password" />
      </FormProvider>
    );
    await act(() => user.click(screen.getByTestId("eye-icon")));
    expect(screen.getByLabelText("Password")).toHaveAttribute("type", "text");

    rerender(
      <FormProvider {...view.result.current}>
        <PasswordInput disabled inputName="password" />
      </FormProvider>
    );

    expect(screen.getByLabelText("Password")).toHaveAttribute(
      "type",
      "password"
    );
  });

  it("hides the password when the input loses focus", async () => {
    const user = userEvent.setup();
    render(fixture());

    const input = screen.getByLabelText("Password");

    await act(() => user.click(input));
    await act(() => user.click(screen.getByTestId("eye-icon")));

    expect(input).toHaveAttribute("type", "text");

    await act(() => user.tab());
    // The first Tab reaches the visibility toggle; focus stays in the group.
    expect(input).toHaveAttribute("type", "text");
    expect(screen.getByTestId("eye-slash-icon")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Hide password" })).toHaveFocus();

    await act(() => user.tab());

    expect(input).toHaveAttribute("type", "password");
    expect(screen.getByTestId("eye-icon")).toBeInTheDocument();
  });

  it("hides and locks the visibility toggle", async () => {
    const user = userEvent.setup();

    const LockedFixture = ({ isLocked }: { isLocked: boolean }) => {
      const form = useForm<FormFields>({ defaultValues: { destination: "" } });
      return (
        <FormProvider {...form}>
          <PasswordInput
            inputName="password"
            isVisibilityLocked={isLocked}
            readOnly={isLocked}
          />
        </FormProvider>
      );
    };

    const { rerender } = render(<LockedFixture isLocked={false} />);
    await act(() => user.click(screen.getByTestId("eye-icon")));
    expect(screen.getByLabelText("Password")).toHaveAttribute("type", "text");

    rerender(<LockedFixture isLocked />);

    const input = screen.getByLabelText("Password");
    expect(input).toHaveAttribute("type", "password");
    expect(input).toHaveAttribute("readonly");
    expect(screen.queryByTestId("eye-icon")).not.toBeInTheDocument();
    expect(screen.queryByTestId("eye-slash-icon")).not.toBeInTheDocument();

    rerender(<LockedFixture isLocked={false} />);
    expect(screen.getByLabelText("Password")).toHaveAttribute("type", "password");
    expect(screen.getByTestId("eye-icon")).toBeInTheDocument();
  });

  it("shows a strong-passphrase strength bar", async () => {
    const user = userEvent.setup();

    const PassphraseFixture = () => {
      const form = useForm<FormFields>({ defaultValues: { destination: "" } });
      return (
        <FormProvider {...form}>
          <PasswordInput
            inputName="passphrase"
            isStrengthCheckEnabled
            strengthMode="passphrase"
            validate={() => true}
          />
        </FormProvider>
      );
    };

    render(<PassphraseFixture />);

    await act(() =>
      user.type(screen.getByLabelText("Password"), "correct horse battery staple 42")
    );

    expect(screen.getByTestId("password-strength-bar")).toBeInTheDocument();
    await waitFor(() =>
      expect(screen.getByTestId("password-strength-text")).toHaveTextContent(
        "Your passphrase is strong"
      )
    );
  });
});
