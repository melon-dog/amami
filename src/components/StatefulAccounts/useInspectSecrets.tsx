import { useDynamicModalContext } from "@amami/components";
import { useNavigate } from "react-router";

import { WalletSecretsModal } from "../../views/settings/secrets/WalletSecretsModal";

/**
 * Closes the current modal flow, opens Settings and the wallet secrets
 * inspector on top of it.
 */
export const useInspectSecrets = (onClose: () => void) => {
  const navigate = useNavigate();
  const { openWith } = useDynamicModalContext();

  return () => {
    onClose();
    void navigate("/settings");
    void openWith(<WalletSecretsModal />);
  };
};
