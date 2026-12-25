import { type SVGProps } from "react";

export type IconSize = "xs" | "sm" | "md" | "lg";

export type IconProps = SVGProps<SVGSVGElement> & {
  /** Default pixel size for this icon; callers can override with `size`. */
  defaultSize?: IconSize;
  /** Shared icon size scale: xs 14, sm 16, md 18, lg 24. */
  size?: IconSize;
  margin?: string;
  marginX?: string;
  marginY?: string;
  marginTop?: string;
  marginRight?: string;
  marginBottom?: string;
  marginLeft?: string;
  padding?: string;
  paddingX?: string;
  paddingY?: string;
  background?: string;
  borderRadius?: string;
};
