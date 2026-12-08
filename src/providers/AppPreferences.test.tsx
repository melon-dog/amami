import { settingsActions } from "@amami/state";

import { AppPreferences } from "./AppPreferences";
import { act, render } from "../mocks/testUtils";

describe("<AppPreferences />", () => {
  it("applies the animations preference to the document element", () => {
    const { store } = render(
      <AppPreferences>
        <p>content</p>
      </AppPreferences>
    );

    act(() => store.dispatch(settingsActions.setAnimationsEnabled(true)));
    expect(document.documentElement.dataset.motion).toBe("full");

    act(() => store.dispatch(settingsActions.setAnimationsEnabled(false)));
    expect(document.documentElement.dataset.motion).toBe("reduced");
  });

  it("removes the attribute on unmount", () => {
    const { unmount } = render(<AppPreferences>content</AppPreferences>);

    unmount();

    expect(document.documentElement.dataset.motion).toBeUndefined();
  });
});
