import { FormLabel } from "../../FormLabel";
import { Button, Field, Input } from "@amami/components";

import { type ReactNode } from "react";
import { useForm } from "react-hook-form";

import { EditAccountIcon } from "../../../assets/icons";
import { ModalContentWrapper } from "../ModalContentWrapper";

const DEFAULT_TITLE = "Name Your Account";

export const NameAccountDisplay = ({
  onSubmit,
  title = DEFAULT_TITLE,
  subtitle,
  extra,
}: {
  onSubmit: (p: { accountName: string }) => void;
  title?: string;
  subtitle?: string;
  /** Additional fields rendered inside the form, before the submit button. */
  extra?: ReactNode;
}) => {
  const { register, handleSubmit } = useForm<{
    accountName: string;
  }>({ mode: "onChange" });
  return (
    <ModalContentWrapper icon={<EditAccountIcon />} subtitle={subtitle} title={title}>
      <form onSubmit={handleSubmit(onSubmit)} style={{ width: "100%" }}>
        <Field.Root>
          <FormLabel>Account name</FormLabel>
          <Input
            data-testid="name"
            type="text"
            {...register("accountName", {
              required: false,
            })}
            placeholder="Optional"
          />
        </Field.Root>
        {extra}

        <Button className="mbs-8 inline-full" size="lg" type="submit">
          Continue
        </Button>
      </form>
    </ModalContentWrapper>
  );
};
