import { withTimeout } from "@amami/core";
import * as Auth from "@amami/social-auth";
import { useAsyncActionHandler, useRestoreSocial } from "@amami/state";
import { getPublicKeyPairFromSk } from "@amami/tezos";
import { minutesToMilliseconds } from "@amami/utils";
import { useCallback } from "react";

import { useToast } from "../../../hooks/useToast";

const LOGIN_TIMEOUT = minutesToMilliseconds(1);

/**
 * Hook to onboard with a social identity provider.
 * Handles the authentication process and adds the account to the user's wallet.
 *
 * @param idp - the identity provider to use for authentication
 * @param onAuth - callback which will be called on a successful authentication
 */
export const useOnboardWithSocial = (idp: Auth.IDP, onAuth: () => void) => {
  const toast = useToast();
  const { isLoading, handleAsyncAction } = useAsyncActionHandler();
  const restoreSocial = useRestoreSocial();

  const onboard = useCallback(
    () =>
      handleAsyncAction(
        async () => {
          Auth.assertSocialLoginEnabled();

          const { secretKey, name, id, email } = await withTimeout(
            () => Auth.forIDP(idp).getCredentials(),
            LOGIN_TIMEOUT
          );
          const { pk, pkh } = await getPublicKeyPairFromSk(secretKey);
          restoreSocial(pk, pkh, email || name || id, idp);
          toast({ description: `Successfully added ${name || id} account`, status: "success" });
          onAuth();
        },
        { title: "Social login failed" }
      ),
    [idp, toast, handleAsyncAction, restoreSocial, onAuth]
  );

  return { isLoading, onboard };
};
