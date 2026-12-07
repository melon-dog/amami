import {
  SOCIAL_LOGIN_DISABLED_MESSAGE,
  assertSocialLoginEnabled,
  isSocialLoginEnabled,
} from ".";

describe("social login availability", () => {
  test("is disabled for every 0.x.x release", () => {
    expect(isSocialLoginEnabled()).toBe(false);
    expect(() => assertSocialLoginEnabled()).toThrow(SOCIAL_LOGIN_DISABLED_MESSAGE);
  });
});
