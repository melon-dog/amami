export type ClassValue = string | number | bigint | false | null | undefined;

export const cn = (...values: ClassValue[]) => values.filter(Boolean).join(" ");

/**
 * Whether animations should play: the app's motion setting wins, and the OS
 * preference only applies while it has not been set (landing, hydration).
 */
export const isMotionEnabled = () => {
  if (typeof document === "undefined") {
    return false;
  }

  const motion = document.documentElement.dataset.motion;

  if (motion === "full") {
    return true;
  }

  if (motion === "reduced") {
    return false;
  }

  return (
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: no-preference)").matches
  );
};
