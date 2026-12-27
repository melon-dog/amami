import { PqScanProgress, RecoveryProgress } from "./PqScanProgress";
import { render, screen } from "../../mocks/testUtils";

const fill = () =>
  screen.getByTestId("scan-progress-bar").firstElementChild as HTMLElement;

const recoveryFill = () =>
  screen.getByTestId("recovery-progress-bar").firstElementChild as HTMLElement;

describe("<PqScanProgress />", () => {
  it("starts empty while preparing", () => {
    render(<PqScanProgress />);

    expect(screen.getByTestId("scan-progress-text")).toHaveTextContent(
      "Preparing…"
    );
    expect(fill()).toHaveStyle({ width: "0%" });
  });

  it("fills with the current account progress", () => {
    render(
      <PqScanProgress
        progress={{
          accountIndex: 1,
          keyIndex: 30,
          keysPerAccount: 60,
          derived: 90,
          matched: 2,
          address: "tz1VSUr8wwNhLAzempoch5d6hLRiTh8Cjcjb",
          label: "Address 3",
        }}
      />
    );

    expect(screen.getByTestId("scan-progress-text")).toHaveTextContent(
      /Address 3 · tz1VSU…8Cjcjb · key 30 of 60/
    );
    expect(fill()).toHaveStyle({ width: "50%" });
    expect(screen.getByText("90 derived · 2 matched")).toBeInTheDocument();
  });

  it("fills with the overall progress while the text stays per account", () => {
    render(
      <PqScanProgress
        progress={{
          accountIndex: 1,
          keyIndex: 30,
          keysPerAccount: 60,
          overallKeyIndex: 90,
          overallKeys: 120,
          derived: 90,
          matched: 2,
          address: "tz1VSUr8wwNhLAzempoch5d6hLRiTh8Cjcjb",
          label: "Address 3",
        }}
      />
    );

    expect(screen.getByTestId("scan-progress-text")).toHaveTextContent(
      /Address 3 · tz1VSU…8Cjcjb · key 30 of 60/
    );
    expect(fill()).toHaveStyle({ width: "75%" });
    expect(screen.getByText("90 derived · 2 matched")).toBeInTheDocument();
  });
});

describe("<RecoveryProgress />", () => {
  it("fills with the encrypted keys progress", () => {
    render(<RecoveryProgress progress={{ done: 1, total: 4 }} />);

    expect(screen.getByTestId("recovery-progress-text")).toHaveTextContent(
      "Encrypting recovered keys · 1 of 4"
    );
    expect(recoveryFill()).toHaveStyle({ width: "25%" });
  });

  it("is full once every key is encrypted", () => {
    render(<RecoveryProgress progress={{ done: 2, total: 2 }} />);

    expect(screen.getByTestId("recovery-progress-text")).toHaveTextContent(
      "Encrypting recovered keys · 2 of 2"
    );
    expect(recoveryFill()).toHaveStyle({ width: "100%" });
  });
});
