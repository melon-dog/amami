import { IconButton } from "@amami/components";

import { useOnboardWithSocial } from "./useOnboardWithSocial";
import { TwitterIcon } from "../../../assets/icons";

export const OnboardWithTwitterButton = ({ onAuth }: { onAuth: () => void }) => {
  const { isLoading, onboard } = useOnboardWithSocial("twitter", onAuth);

  return (
    <IconButton
      className="text-black"
      aria-label="Twitter SSO"
      data-testid="login-button-twitter"
      loading={isLoading}
      onClick={onboard}
      size="lg"
      variant="socialLogin"
    >
      <TwitterIcon className="fill-current" />
    </IconButton>
  );
};
