import { FormLabel } from "../../FormLabel";
import { Button, Field, Input } from "@amami/components";

import { useForm } from "react-hook-form";

import { EditAccountIcon } from "../../../assets/icons";
import { ModalContentWrapper } from "../ModalContentWrapper";

const DEFAULT_TITLE = "Name Your Account";

export const NameAccountDisplay = ({
  onSubmit,
  title = DEFAULT_TITLE,
  subtitle,
}: {
  onSubmit: (p: { accountName: string }) => void;
  title?: string;
  subtitle?: string;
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

        <Button className="mbs-8 inline-full" size="lg" type="submit">
          Continue
        </Button>
      </form>
    </ModalContentWrapper>
  );
};
