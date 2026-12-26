// The web bundle imports UI primitives directly instead of through the
// `@amami/components` barrel: the barrel re-exports the whole app UI and would
// pull Redux/Taquito into the standalone landing. Add the app primitives the
// landing or legal pages need here.
export { ReactIdenticon } from "../../libs/components/src/components/ReactIdenticon";
export { Button, ButtonLink, getButtonClassName } from "../../libs/components/src/ui/button";
export { Card } from "../../libs/components/src/ui/data-display";
export { Popover } from "../../libs/components/src/ui/popover";
export { Capsule, IconTile, Separator } from "../../libs/components/src/ui/primitives";
export { cn } from "../../libs/components/src/ui/utils";
export { hashString } from "../../libs/components/src/utils/hash";
export { AccountTileBase, gradientFromColor } from "../components/AccountTile/AccountTileBase";
export { AppVersion } from "../components/AppVersion";

export const networkGradient = (color: string) =>
  `linear-gradient(180deg, color-mix(in srgb, var(${color}) 35%, transparent) -41.53%, transparent 34.71%)`;

export const MAINNET_GRADIENT = networkGradient("--color-content-glow");

export const CONTENT_GLOW =
  "radial-gradient(120% 60% at 50% 0%, color-mix(in srgb, var(--color-content-glow) 8%, transparent), transparent 70%)";

// Fixed vertical radius so every web page gets the same glow size instead of
// scaling it with the page height.
export const WEB_PAGE_GLOW =
  "radial-gradient(120% 1536px at 50% 0%, color-mix(in srgb, var(--color-content-glow) 8%, transparent), transparent 70%)";

export const NETWORK_GLOW =
  "radial-gradient(120% 60% at 50% 0%, color-mix(in srgb, var(--color-network-glow) 9%, transparent), transparent 70%)";
