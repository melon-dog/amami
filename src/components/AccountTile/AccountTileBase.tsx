import { type ComponentProps, type ReactNode } from "react";

type GradientBaseOptions = {
  mainBackgroundColor?: string;
  opacity?: string;
};

export type IconGradientOptions = GradientBaseOptions &
  (
    | { type: "linear"; end?: string }
    | { type?: "radial"; radius: string; left?: string; top?: string }
  );

export const gradientFromColor = (
  color: string,
  options: IconGradientOptions
) => {
  const { mainBackgroundColor = "var(--color-gray-900)", opacity = "60" } = options;
  const opacityHex = opacity.padStart(2, "0");
  const colorWithAlpha = color.startsWith("var(")
    ? `color-mix(in srgb, ${color} ${((parseInt(opacityHex, 16) / 255) * 100).toFixed(2)}%, transparent)`
    : `${color}${opacityHex}`;

  if (options.type === "linear") {
    const { end = "100%" } = options;
    return `linear-gradient(to bottom, ${colorWithAlpha} 0%, transparent ${end}), ${mainBackgroundColor}`;
  }

  const { radius, left = "0px", top = "0px" } = options;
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
