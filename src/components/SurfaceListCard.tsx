import { type ReactNode } from "react";

/**
 * Simple surface wrapper for list views (Operations, ...).
 *
 * Centralizes the list container's radius/background/padding/shadow so every
 * list view shares the same visual language as the account cards.
 */
export const SurfaceListCard = ({ children }: { children: ReactNode }) => (
  <div className="mbe-5 rounded-lg bg-gray-900/90 p-4 shadow-xs">
    {children}
  </div>
);