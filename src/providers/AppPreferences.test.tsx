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

  it("applies the color theme to the document element", () => {
    const { store } = render(<AppPreferences>content</AppPreferences>);

    expect(document.documentElement.dataset.theme).toBe("classic");

    act(() => store.dispatch(settingsActions.setTheme("sushi")));
    expect(document.documentElement.dataset.theme).toBe("sushi");
  });

  it("removes the attributes on unmount", () => {
    const { unmount } = render(<AppPreferences>content</AppPreferences>);

    unmount();

    expect(document.documentElement.dataset.motion).toBeUndefined();
    expect(document.documentElement.dataset.theme).toBeUndefined();
  });
});
