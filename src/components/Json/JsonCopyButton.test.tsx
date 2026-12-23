import { JsonCopyButton } from "./JsonCopyButton";
import { fireEvent, render, screen } from "../../mocks/testUtils";

const clipboardWriteText = vi.fn();

beforeEach(() => {
  clipboardWriteText.mockClear();
  Object.defineProperty(window, "electronAPI", {
    configurable: true,
    value: { clipboardClear: vi.fn(), clipboardWriteText },
  });
});

describe("<JsonCopyButton />", () => {
  it("copies the json and shows the copied notice", async () => {
    render(<JsonCopyButton testId="json-copy" value='{"a":1}' />);

    fireEvent.click(screen.getByTestId("json-copy"));

    expect(clipboardWriteText).toHaveBeenCalledWith('{"a":1}', false);
    expect(await screen.findByText("Copied", { exact: true })).toBeVisible();
  });

  it("renders the icon with an inherited stroke", () => {
    render(<JsonCopyButton value="{}" />);

    const icon = screen.getByRole("button", { name: "Copy JSON" }).querySelector("svg");

    expect(icon).toHaveClass("stroke-current");
  });

  it("uses the given label as the accessible name", () => {
    render(<JsonCopyButton label="Copy final proof JSON" value="{}" />);

    expect(
      screen.getByRole("button", { name: "Copy final proof JSON" })
    ).toBeInTheDocument();
  });
});
