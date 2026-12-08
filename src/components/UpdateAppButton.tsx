import { Button } from "@amami/components";
import { useEffect, useState } from "react";

import { FlipForwardEnergy } from "../assets/icons";

/**
 * Button component to allow users see and download app update when available.
 */
export const UpdateAppButton = () => {
  const [isAppUpdateAvailable, setIsAppUpdateAvailable] = useState(false);
  const appWindow = window as any;

  // useEffect(() => {
  //   setIsAppUpdateAvailable(true);
  // }, []);

  // Listen to event from electron on having update available.
  useEffect(() => {
    if (appWindow && appWindow.electronAPI) {
      appWindow.electronAPI.onAppUpdateDownloaded((_event: any) => setIsAppUpdateAvailable(true));
    }
  }, [appWindow]);

  const startUpdate = () => {
    if (appWindow && appWindow.electronAPI) {
      appWindow.electronAPI.installAppUpdateAndQuit();
    }
  };

  return isAppUpdateAvailable ? (
    <div className="mbs-6 mbe-1.5">
      <Button
        className="
          cursor-pointer justify-start bg-green px-2 py-1.75 block-8 inline-full
          hover:bg-green-light
          motion-safe:animate-pulse
        "
        onClick={startUpdate}
      >
        <FlipForwardEnergy />
        <p className="ms-1 text-sm text-black">Update Amami</p>
      </Button>
    </div>
  ) : null;
};
