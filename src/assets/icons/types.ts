import { type SVGProps } from "react";

export type IconProps = SVGProps<SVGSVGElement> & {
  _hover?: { color?: string; fill?: string; stroke?: string };
  display?: string;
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
  textAlign?: string;
  background?: string;
  borderRadius?: string;
};
