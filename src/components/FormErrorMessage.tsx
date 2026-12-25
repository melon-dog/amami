import { useFieldContext } from "@amami/components";
import { type ComponentProps } from "react";

import { ExclamationIcon } from "../assets/icons";

export const FormErrorMessage = ({ children, id, ...props }: ComponentProps<"span">) => {
  const field = useFieldContext();

  return (
    <span
      {...props}
      className="mbs-2 flex items-center text-[14px] text-danger"
      id={id ?? field?.errorId}
      role="alert"
    >
      <ExclamationIcon className="me-1.5 shrink-0 block-3.5 inline-3.5" />
      {children}
    </span>
  );
};
