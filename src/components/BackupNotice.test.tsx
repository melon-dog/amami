import {
  type AmamiStore,
  makeStore,
  settingsActions,
} from "@amami/state";

import { BackupNotice } from "./BackupNotice";
import { act, fireEvent, render, screen } from "../mocks/testUtils";

let store: AmamiStore;

beforeEach(() => {
  store = makeStore();
});

describe("<BackupNotice />", () => {
  it("is shown until a backup is downloaded", () => {
    render(<BackupNotice />, { store });

    expect(screen.getByTestId("backup-notice")).toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent("No backup yet");
    expect(screen.getByRole("alert")).toHaveTextContent(
      "The rescue key is not a backup: it cannot recover a lost key, only the " +
      "account's funds if the network deprecates an insecure signature scheme."
    );
    act(() => {
      store.dispatch(settingsActions.recordBackup(100));
    });
    expect(screen.queryByTestId("backup-notice")).not.toBeInTheDocument();
  });

  it("warns that the backup is out of date after a new secret", () => {
    store.dispatch(settingsActions.recordBackup(100));
    render(<BackupNotice />, { store });

    act(() => {
      store.dispatch(settingsActions.recordSecretSaved(200));
    });

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Your backup is out of date"
    );
    expect(screen.getByRole("alert")).toHaveTextContent(
      "You saved new secrets after your last backup."
    );
    expect(screen.getByRole("alert")).not.toHaveTextContent(
      "your funds cannot be recovered"
    );
  });

  it("can be dismissed until the next secret", () => {
    store.dispatch(settingsActions.recordBackup(100));
    render(<BackupNotice />, { store });
    act(() => {
      store.dispatch(settingsActions.recordSecretSaved(200));
    });
    expect(screen.getByTestId("backup-notice")).toBeInTheDocument();

    fireEvent.click(screen.getByTestId("backup-notice-dismiss"));
    expect(screen.queryByTestId("backup-notice")).not.toBeInTheDocument();

    act(() => {
      store.dispatch(settingsActions.recordSecretSaved(300));
    });
    expect(screen.getByTestId("backup-notice")).toBeInTheDocument();
  });
});
