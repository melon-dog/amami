import { type ComponentProps } from "react";

import { ExclamationIcon } from "../assets/icons";

export const FormErrorMessage = ({ children, ...props }: ComponentProps<"p">) => (
  <span {...props} className="mbs-2 flex items-center text-[14px] text-orange">
    <ExclamationIcon className="me-1.5 shrink-0 block-3.5 inline-3.5" />
    {children}
  </span>
);
