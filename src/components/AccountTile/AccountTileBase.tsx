import { type ComponentProps, type ReactNode } from "react";

export type IconGradientOptions = {
  radius: string;
  left?: string;
  top?: string;
  mainBackgroundColor?: string;
  opacity?: string;
};

export const gradientFromColor = (
  color: string,
  {
    radius,
    left = "0px",
    top = "0px",
    mainBackgroundColor = "var(--color-gray-900)",
    opacity = "60", // hex value string
  }: IconGradientOptions
) => {
  const colorWithAlpha = color.startsWith("var(")
    ? `color-mix(in srgb, ${color} ${((parseInt(opacity, 16) / 255) * 100).toFixed(2)}%, transparent)`
    : `${color}${opacity}`;

  return `radial-gradient(circle farthest-side at ${left} ${top}, ${colorWithAlpha} 0%, ${colorWithAlpha} ${parseInt(radius) / 4}px, transparent ${radius}), ${mainBackgroundColor}`;
};

export const AccountTileBase = ({
  icon,
  leftElement,
  rightElement,
  className,
  ...flexProps
}: {
  icon: ReactNode;
  leftElement: ReactNode;
  rightElement: ReactNode;
} & ComponentProps<"div">) => (
  <div
    data-testid="account-tile-base"
    {...flexProps}
    className={`
      mbe-4 flex items-center rounded-2xl border border-gray-800 p-4 block-22.5
      ${className ?? ""}
    `}
  >
    {icon}
    <div className="flex flex-1 items-center justify-between">
      {leftElement}
      {rightElement}
    </div>
  </div>
);
