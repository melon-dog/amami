import { type IconProps } from "./types";

import { OutgoingArrow } from "./OutgoingArrow";

export const IncomingArrow = ({ className, ...props }: IconProps) => (
  <OutgoingArrow
    {...props}
    className={["rotate-180", className].filter(Boolean).join(" ")}
  />
);
