import { type SocialProvider, enabledSocialProviders } from "@amami/social-auth";
import { useEffect, useState } from "react";

const getElectronAPI = () =>
  (window as unknown as { electronAPI?: typeof window.electronAPI }).electronAPI;

export const useAvailableSocialProviders = () => {
  const [providers, setProviders] = useState<SocialProvider[]>([]);

  useEffect(() => {
    const getSocialProviders = getElectronAPI()?.getSocialProviders;

    if (!getSocialProviders) {
      return;
    }

    let isActive = true;

    void getSocialProviders()
      .then(providerIds => {
        if (!isActive) {
          return;
        }

        const availableProviders = new Set(providerIds);
        setProviders(
          enabledSocialProviders().filter(provider => availableProviders.has(provider.id))
        );
      })
      .catch(() => {
        if (isActive) {
          setProviders([]);
        }
      });

    return () => {
      isActive = false;
    };
  }, []);

  return providers;
};
