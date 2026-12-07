import { type ComponentProps } from "react";

import { CloseDrawerButton } from "./CloseDrawerButton";

export const DrawerTopButtons = ({
  onClose,
  ...props
}: { onClose: () => void } & ComponentProps<"div">) => (
  <div {...props} className="flex cursor-pointer justify-end pbe-7.5">
    <CloseDrawerButton onClose={onClose} />
  </div>
);
