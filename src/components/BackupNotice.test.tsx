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
    act(() => {
      store.dispatch(settingsActions.recordBackup(100));
    });
    expect(screen.queryByTestId("backup-notice")).not.toBeInTheDocument();
  });

  it("reappears after a new secret and can be dismissed", () => {
    store.dispatch(settingsActions.recordBackup(100));
    render(<BackupNotice />, { store });
    expect(screen.queryByTestId("backup-notice")).not.toBeInTheDocument();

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
