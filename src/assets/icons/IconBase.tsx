import { type IconProps } from "./types";

export const DEFAULT_ICON_SIZE = 24;

export const IconBase = ({
  width = DEFAULT_ICON_SIZE,
  height = DEFAULT_ICON_SIZE,
  fill = "none",
  xmlns = "http://www.w3.org/2000/svg",
  style,
  margin,
  marginX,
  marginY,
  marginTop,
  marginRight,
  marginBottom,
  marginLeft,
  padding,
  paddingX,
  paddingY,
  background,
  borderRadius,
  ...props
}: IconProps) => (
  <svg
    xmlns={xmlns}
    width={width}
    height={height}
    fill={fill}
    style={{
      flexShrink: 0,
      ...(background ? { background } : {}),
      ...(borderRadius ? { borderRadius } : {}),
      ...(padding ? { padding } : {}),
      ...(paddingX ? { paddingLeft: paddingX, paddingRight: paddingX } : {}),
      ...(paddingY ? { paddingTop: paddingY, paddingBottom: paddingY } : {}),
      ...(margin ? { margin } : {}),
      ...(marginX ? { marginLeft: marginX, marginRight: marginX } : {}),
      ...(marginY ? { marginTop: marginY, marginBottom: marginY } : {}),
      ...(marginTop ? { marginTop } : {}),
      ...(marginRight ? { marginRight } : {}),
      ...(marginBottom ? { marginBottom } : {}),
      ...(marginLeft ? { marginLeft } : {}),
      ...style,
    }}
    {...props}
  />
);
