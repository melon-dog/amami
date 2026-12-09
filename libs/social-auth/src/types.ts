/**
 * Legacy identity providers kept for backwards compatibility with social
 * accounts created by older versions of the app. New social accounts are
 * created as deterministic mnemonic accounts and only use `SocialProviderId`.
 */
export type IDP = "google" | "email" | "reddit" | "facebook" | "twitter" | "apple";

/**
 * Providers supported by the social onboarding.
 *
 * Internal ids use `twitter` because `x` is too generic; the user-facing label
 * is still "X".
 */
export type SocialProviderId = "google" | "twitter";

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
