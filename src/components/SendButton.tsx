import { type ComponentProps } from "react";
import { Button, cn } from "@amami/components";

import { OutgoingArrow } from "../assets/icons";

export const SendButton = ({
  onClick,
  className,
  ...buttonProps
}: { onClick: () => void } & ComponentProps<typeof Button>) => (
  <Button
    onClick={onClick}
    variant="specialCTA"
    {...buttonProps}
    className={cn("min-inline-15", className)}
  >
    <OutgoingArrow stroke="currentcolor" />
    <p className="ms-1">Send</p>
  </Button>
);
