/**
 * Legacy identity providers kept for backwards compatibility with social
 * accounts created by older versions of the app. New social accounts are
 * created as deterministic mnemonic accounts and only use `SocialProviderId`.
 */
export type IDP = "google" | "email" | "reddit" | "facebook" | "twitter" | "apple";

/**
 * Providers supported by the social onboarding.
 *
 * X is wired into the provider config from the start, but remains disabled
 * until its OAuth client and callback are configured.
 */
export type SocialProviderId = "google" | "x";

/**
 * The stable identity returned by a social provider.
 *
 * `userId` must be an immutable provider identifier:
 * - Google: the OpenID Connect `sub` claim.
 * - X: the numeric user `id` from `GET /2/users/me`.
 *
 * Never use a mutable field (email, username, name) as the seed input.
 */
export type SocialIdentity = {
  provider: SocialProviderId;
  userId: string;
  name?: string;
  username?: string;
  email?: string;
};

export type SocialProvider = {
  id: SocialProviderId;
  label: string;
  enabled: boolean;
};
