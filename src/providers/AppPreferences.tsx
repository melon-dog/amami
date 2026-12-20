import { useAnimationsEnabled, useTheme } from "@amami/state";
import { type PropsWithChildren, useLayoutEffect } from "react";

export const AppPreferences = ({ children }: PropsWithChildren) => {
  const animationsEnabled = useAnimationsEnabled();
  const theme = useTheme();

  useLayoutEffect(() => {
    document.documentElement.dataset.motion = animationsEnabled ? "full" : "reduced";
    document.documentElement.dataset.theme = theme;

    return () => {
      delete document.documentElement.dataset.motion;
      delete document.documentElement.dataset.theme;
    };
  }, [animationsEnabled, theme]);

  return <>{children}</>;
};
