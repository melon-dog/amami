import { BackupProgress } from "./BackupProgress";
import { render, screen } from "../mocks/testUtils";

const progressBar = () => screen.getByTestId("backup-progress-bar");
const progressFill = () => progressBar().firstElementChild as HTMLElement;

describe("<BackupProgress />", () => {
  it("shows an empty bar while preparing", () => {
    render(<BackupProgress done={0} total={0} />);

    expect(progressBar()).toHaveAttribute("aria-valuenow", "0");
    expect(progressBar()).toHaveAttribute("aria-valuemax", "0");
    expect(progressFill()).toHaveStyle({ width: "0%" });
    expect(screen.getByText("Preparing…")).toBeInTheDocument();
  });

  it("fills the bar with the progress", () => {
    render(<BackupProgress done={3} total={12} />);

    expect(progressBar()).toHaveAttribute("aria-valuenow", "3");
    expect(progressBar()).toHaveAttribute("aria-valuemax", "12");
    expect(progressFill()).toHaveStyle({ width: "25%" });
    expect(screen.getByText("3 of 12 secrets")).toBeInTheDocument();
  });

  it("reaches a full bar when done", () => {
    render(<BackupProgress done={12} total={12} />);

    expect(progressFill()).toHaveStyle({ width: "100%" });
    expect(screen.getByText("12 of 12 secrets")).toBeInTheDocument();
  });
});
