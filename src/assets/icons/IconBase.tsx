import { type IconProps, type IconSize } from "./types";

export const ICON_SIZES: Record<IconSize, number> = {
  xs: 14,
  sm: 16,
  md: 18,
  lg: 24,
};

export const DEFAULT_ICON_SIZE = ICON_SIZES.lg;

export const IconBase = ({
  "aria-hidden": ariaHidden = true,
  defaultSize = "lg",
  size,
  width,
  height,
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
}: IconProps) => {
  const sizePx = size ? `${ICON_SIZES[size]}px` : undefined;
  const defaultPx =
    defaultSize === "lg" ? DEFAULT_ICON_SIZE : `${ICON_SIZES[defaultSize]}px`;

  return (
    <svg
      xmlns={xmlns}
      width={width ?? sizePx ?? defaultPx}
      height={height ?? sizePx ?? defaultPx}
      fill={fill}
      aria-hidden={ariaHidden}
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
};
