import { type SocialIdentity, type SocialProvider } from "./types";

/**
 * Providers shown in the social onboarding. The OAuth client IDs and endpoints
 * live in `public/social-providers.json`, which is used by the Electron main
 * process. Keeping the public list here avoids shipping those details to the
 * renderer and keeps the provider buttons provider-agnostic.
 */
export const SOCIAL_PROVIDERS: SocialProvider[] = [
  { id: "google", label: "Google", enabled: true },
  { id: "twitter", label: "X", enabled: true },
];

export const enabledSocialProviders = () => SOCIAL_PROVIDERS.filter(provider => provider.enabled);

const SOCIAL_PROVIDERS_BY_ID = new Map(SOCIAL_PROVIDERS.map(provider => [provider.id, provider]));

export const socialProviderLabel = (provider: SocialProvider["id"]) =>
  SOCIAL_PROVIDERS_BY_ID.get(provider)?.label ?? provider;

/**
 * Human-readable account label. It is only used locally for the account name
 * and can be changed by the user.
 */
export const socialIdentityLabel = (identity: SocialIdentity) => {
  if (identity.provider === "twitter" && identity.username) {
    return identity.name ? `${identity.name} (@${identity.username})` : `@${identity.username}`;
  }

  return (
    identity.email || identity.name || identity.username || socialProviderLabel(identity.provider)
  );
};
