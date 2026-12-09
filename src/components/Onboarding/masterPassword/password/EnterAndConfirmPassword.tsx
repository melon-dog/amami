import { Button, Field } from "@amami/components";
import { FormProvider, useForm } from "react-hook-form";

import { LockIcon } from "../../../../assets/icons";
import { FormErrorMessage } from "../../../FormErrorMessage";
import { PasswordInput } from "../../../PasswordInput";
import { ModalContentWrapper } from "../../ModalContentWrapper";

export const EnterAndConfirmPassword = ({
  onSubmit: onSubmitPassword,
  isLoading,
}: {
  onSubmit: (password: string) => void;
  isLoading: boolean;
}) => {
  type ConfirmPasswordFormValues = {
    password: string;
    confirm: string;
  };

  const form = useForm<ConfirmPasswordFormValues>({
    mode: "onChange",
  });

  const {
    handleSubmit,
    formState: { errors, isValid },
    getValues,
  } = form;

  const onSubmit = ({ confirm }: ConfirmPasswordFormValues) => onSubmitPassword(confirm);

  return (
    <ModalContentWrapper
      icon={<LockIcon />}
      subtitle="Please choose a master password for Amami. You will need to use this master password in order to perform any operations within Amami."
      title="Amami Master Password"
    >
      <FormProvider {...form}>
        <form onSubmit={handleSubmit(onSubmit)} style={{ width: "100%" }}>
          <Field.Root invalid={!!errors.password}>
            <PasswordInput
              data-testid="password"
              inputName="password"
              isStrengthCheckEnabled
              placeholder="Enter your master password"
            />
            {errors.password && <FormErrorMessage>{errors.password.message}</FormErrorMessage>}
          </Field.Root>

          <Field.Root className="mbs-6" invalid={!!errors.confirm}>
            <PasswordInput
              data-testid="confirmation"
              inputName="confirm"
              label="Confirm Master Password"
              placeholder="Confirm your master password"
              required="Confirmation is required"
              validate={(val: string) =>
                getValues("password") === val || "Your master passwords do not match"
              }
            />
            {errors.confirm && <FormErrorMessage>{errors.confirm.message}</FormErrorMessage>}
          </Field.Root>
          <Button
            className="mbs-8 inline-full"
            disabled={!isValid || isLoading}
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
