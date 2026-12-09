import { Button, Field } from "@amami/components";
import { FormProvider, useForm } from "react-hook-form";

import { LockIcon } from "../../../../assets/icons";
import { FormErrorMessage } from "../../../FormErrorMessage";
import { PasswordInput } from "../../../PasswordInput";
import { ModalContentWrapper } from "../../ModalContentWrapper";

export const EnterPassword = ({
  onSubmit: onSubmitPassword,
  isLoading,
}: {
  onSubmit: (s: string) => void;
  isLoading: boolean;
}) => {
  const form = useForm<{
    password: string;
  }>({
    mode: "onTouched",
  });

  const {
    handleSubmit,
    formState: { errors, isValid },
  } = form;

  const onSubmit = (p: { password: string }) => {
    onSubmitPassword(p.password);
  };

  return (
    <ModalContentWrapper
      icon={<LockIcon />}
      subtitle="Enter your master password for Amami."
      title="Amami Master Password"
    >
      <FormProvider {...form}>
        <form onSubmit={handleSubmit(onSubmit)} style={{ width: "100%" }}>
          <Field.Root invalid={!!errors.password}>
            <PasswordInput data-testid="password" inputName="password" />
            {errors.password && <FormErrorMessage>{errors.password.message}</FormErrorMessage>}
          </Field.Root>

          <Button
            className="mbs-8 inline-full"
            disabled={!isValid}
            loading={isLoading}
            loadingText="Submit"
            size="lg"
            type="submit"
          >
            Submit
          </Button>
        </form>
      </FormProvider>
    </ModalContentWrapper>
  );
};
