export const JWT_AUTH_DOMAIN = "https://kukai.eu.auth0.com";

/**
 * Social login is disabled for every 0.x.x release because the OAuth redirect
 * page and provider credentials are not configured yet. Revisit this before
 * 1.0.0 and return true once they are available.
 */
export const isSocialLoginEnabled = (): boolean => false;

export const SOCIAL_LOGIN_DISABLED_MESSAGE = "Social login is not available in this version.";

/**
 * Throws when a social login flow is attempted while the feature is disabled.
 * Callers are expected to run inside `handleAsyncAction` so the error is shown
 * as a toast instead of crashing the app.
 */
export const assertSocialLoginEnabled = () => {
  if (!isSocialLoginEnabled()) {
    throw new Error(SOCIAL_LOGIN_DISABLED_MESSAGE);
  }
};
