import { useAnimationsEnabled } from "@amami/state";
import { type PropsWithChildren, useLayoutEffect } from "react";

export const AppPreferences = ({ children }: PropsWithChildren) => {
  const animationsEnabled = useAnimationsEnabled();

  useLayoutEffect(() => {
    document.documentElement.dataset.motion = animationsEnabled ? "full" : "reduced";

    return () => {
      delete document.documentElement.dataset.motion;
    };
  }, [animationsEnabled]);

  return <>{children}</>;
};
