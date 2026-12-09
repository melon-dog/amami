import { OutgoingArrow } from "./OutgoingArrow";
import { type IconProps } from "./types";

export const IncomingArrow = ({ className, ...props }: IconProps) => (
  <OutgoingArrow
    {...props}
    className={["rotate-180", className].filter(Boolean).join(" ")}
  />
);
