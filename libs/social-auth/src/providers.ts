import { type SocialIdentity, type SocialProvider } from "./types";

/**
 * Providers shown in the social onboarding. The OAuth client IDs and endpoints
 * live in `public/social-providers.json`, which is used by the Electron main
 * process. Keeping the public list here avoids shipping those details to the
 * renderer and keeps the provider buttons provider-agnostic.
 */
export const SOCIAL_PROVIDERS = [
  { id: "google", label: "Google", enabled: true },
  { id: "x", label: "X", enabled: false },
] satisfies SocialProvider[];

export const enabledSocialProviders = () => SOCIAL_PROVIDERS.filter(provider => provider.enabled);

export const socialProviderLabel = (provider: SocialProvider["id"]) =>
  SOCIAL_PROVIDERS.find(item => item.id === provider)?.label ?? provider;

/**
 * Human-readable account label. It is only used locally for the account name
 * and can be changed by the user.
 */
export const socialIdentityLabel = (identity: SocialIdentity) => {
  if (identity.provider === "x" && identity.username) {
    return identity.name ? `${identity.name} (@${identity.username})` : `@${identity.username}`;
  }

  return (
    identity.email || identity.name || identity.username || socialProviderLabel(identity.provider)
  );
};
