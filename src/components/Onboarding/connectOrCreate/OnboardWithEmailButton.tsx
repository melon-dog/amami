import { IconButton } from "@amami/components";

import { useOnboardWithSocial } from "./useOnboardWithSocial";
import { EmailIcon } from "../../../assets/icons";

export const OnboardWithEmailButton = ({ onAuth }: { onAuth: () => void }) => {
  const { isLoading, onboard } = useOnboardWithSocial("email", onAuth);

  return (
    <IconButton
      className="
        text-black
        hover:bg-gray-600 hover:text-white
      "
      aria-label="Email SSO"
      data-testid="login-button-email"
      loading={isLoading}
      onClick={onboard}
      size="lg"
      variant="socialLogin"
    >
      <EmailIcon className="fill-current" />
    </IconButton>
  );
};
