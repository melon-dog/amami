import { IconButton } from "@amami/components";

import { useOnboardWithSocial } from "./useOnboardWithSocial";
import { GoogleIcon } from "../../../assets/icons";

export const OnboardWithGoogleButton = ({ onAuth }: { onAuth: () => void }) => {
  const { isLoading, onboard } = useOnboardWithSocial("google", onAuth);

  return (
    <IconButton
      aria-label="Google SSO"
      data-testid="login-button-google"
      loading={isLoading}
      onClick={onboard}
      size="lg"
      variant="socialLogin"
    >
      <GoogleIcon />
    </IconButton>
  );
};
