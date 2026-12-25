import { SHADOWNET } from "@amami/tezos";

import { useOperationProgress } from "./useOperationProgress";
import { SuccessStep } from "./SuccessStep";
import { render, screen } from "../../mocks/testUtils";

vi.mock("./useOperationProgress", () => ({
  useOperationProgress: vi.fn(),
}));

beforeEach(() => {
  vi.mocked(useOperationProgress).mockReturnValue({ state: "waiting" });
});

describe("<SuccessStep />", () => {
  it("shows the live progress and explains that closing the modal will not cancel it", () => {
    render(<SuccessStep hash="operation-hash" network={SHADOWNET} />);

    expect(screen.getByRole("heading", { name: "Operation Submitted" })).toBeVisible();
    expect(screen.getByText("Waiting for the operation to be included in a block…")).toBeVisible();
    expect(screen.getByRole("progressbar", { name: "Operation progress" })).toHaveAttribute(
      "aria-valuenow",
      "0"
    );
    expect(screen.getByRole("progressbar").lastElementChild).toHaveClass(
      "origin-left",
      "inset-s-0",
      "inline-1/4",
      "motion-safe:animate-operation-progress"
    );
    expect(
      screen.getByText("You can close this window at any time. Closing it won't cancel the operation.")
    ).toBeVisible();
    expect(screen.getByRole("heading").parentElement?.previousElementSibling).toHaveClass(
      "text-success"
    );
    expect(screen.getByRole("button", { name: "See all Operations" })).toBeVisible();
    expect(screen.getByRole("link", { name: "View in TzKT" })).toHaveAttribute(
      "href",
      `${SHADOWNET.tzktExplorerUrl}/operation-hash`
    );
  });

  it("shows completion when the operation is finalized", () => {
    vi.mocked(useOperationProgress).mockReturnValue({ state: "confirmed" });

    render(<SuccessStep hash="operation-hash" network={SHADOWNET} />);

    expect(screen.getByText("Confirmed on the Tezos network.")).toBeVisible();
    expect(screen.getByRole("progressbar", { name: "Operation progress" })).toHaveAttribute(
      "aria-valuenow",
      "2"
    );
  });

  it("keeps the first segment green and animates the final segment while awaiting confirmation", () => {
    vi.mocked(useOperationProgress).mockReturnValue({ state: "included" });

    render(<SuccessStep hash="operation-hash" network={SHADOWNET} />);

    const progressbar = screen.getByRole("progressbar", { name: "Operation progress" });

    expect(progressbar.firstElementChild).toHaveClass("w-1/2", "bg-primary");
    expect(progressbar.lastElementChild).toHaveClass(
      "origin-left",
      "inset-s-1/2",
      "inline-1/4",
      "motion-safe:animate-operation-progress"
    );
    expect(progressbar).toHaveAttribute("aria-valuenow", "1");
  });
});
