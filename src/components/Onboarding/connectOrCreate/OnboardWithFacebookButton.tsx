import { IconButton } from "@amami/components";

import { useOnboardWithSocial } from "./useOnboardWithSocial";
import { FacebookIcon } from "../../../assets/icons";

export const OnboardWithFacebookButton = ({ onAuth }: { onAuth: () => void }) => {
  const { isLoading, onboard } = useOnboardWithSocial("facebook", onAuth);

  return (
    <IconButton
      aria-label="Facebook SSO"
      data-testid="login-button-facebook"
      loading={isLoading}
      onClick={onboard}
      size="lg"
      variant="socialLogin"
    >
      <FacebookIcon />
    </IconButton>
  );
};
