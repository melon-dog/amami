import { Field, cn, useFieldContext } from "@amami/components";
import { type ComponentProps } from "react";

import { ExclamationIcon } from "../assets/icons";

export const FormErrorMessage = ({
  children,
  className,
  id,
  ...props
}: ComponentProps<"span">) => {
  const field = useFieldContext();

  return (
    <Field.ErrorText
      {...props}
      className={cn("flex items-center", className)}
      id={id ?? field?.errorId}
    >
      <ExclamationIcon className="me-1.5 shrink-0 block-3.5 inline-3.5" />
      {children}
    </Field.ErrorText>
  );
};
