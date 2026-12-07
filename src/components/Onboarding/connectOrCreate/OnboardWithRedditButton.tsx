import { IconButton } from "@amami/components";

import { useOnboardWithSocial } from "./useOnboardWithSocial";
import { RedditIcon } from "../../../assets/icons";

export const OnboardWithRedditButton = ({ onAuth }: { onAuth: () => void }) => {
  const { isLoading, onboard } = useOnboardWithSocial("reddit", onAuth);

  return (
    <IconButton
      aria-label="Reddit SSO"
      data-testid="login-button-reddit"
      loading={isLoading}
      onClick={onboard}
      size="lg"
      variant="socialLogin"
    >
      <RedditIcon />
    </IconButton>
  );
};
