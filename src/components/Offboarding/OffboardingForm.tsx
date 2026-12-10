import { useAsyncActionHandler } from "@amami/state";
import { Button, Checkbox, Dialog, Field, Input, Separator } from "@amami/components";

import { FormProvider, useForm } from "react-hook-form";

import { WarningIcon } from "../../assets/icons";
import { offboardWallet } from "../../utils/offboard";
import { FormErrorMessage } from "../FormErrorMessage";

const CONFIRMATION_CODE = "wasabi";

export const OffboardingForm = () => {
  const form = useForm<{ check: boolean; confirmationCode: string }>({
    mode: "onTouched",
  });
  const {
    register,
    handleSubmit,
    formState: { isValid, errors },
    getValues,
  } = form;
  const { isLoading, handleAsyncAction } = useAsyncActionHandler();

  const onSubmit = () => {
    if (!getValues("check") || getValues("confirmationCode") !== CONFIRMATION_CODE) {
      return;
    }
    return handleAsyncAction(() => offboardWallet());
  };

  return (
    <FormProvider {...form}>
      <form onSubmit={handleSubmit(onSubmit)}>
        <Dialog.CloseTrigger aria-label="Close" />

        <Dialog.Header className="mbe-2.5 text-center">
          <div>
            <WarningIcon className="mx-auto mbe-5 block-10 inline-10" />
            <h2 className="font-semibold">Off-board Wallet</h2>
          </div>
        </Dialog.Header>
        <div>
          <p className="mbe-2 text-center text-sm font-bold text-gray-400">
            This will permanently remove any data from this computer.
          </p>
          <p className="text-center text-sm text-gray-400">
            Please enter « {CONFIRMATION_CODE} » to confirm. The accounts are still available to be
            imported in the future; in order to regain access to your accounts, please make sure
            that you keep the recovery phrase.
          </p>
          <Dialog.Body>
            <Separator className="my-5 border-gray-700" />
            <Field.Root invalid={!!errors.check}>
              <Checkbox.Root {...register("check", { required: true })}>
                <Checkbox.HiddenInput />
                <Checkbox.Control>
                  <Checkbox.Indicator />
                </Checkbox.Control>
                <Checkbox.Label>
                  <p className="ms-2 text-base font-bold">
                    I have read the warning and I am certain I want to remove my private keys
                    locally. I also made sure to keep my recovery phrase.
                  </p>
                </Checkbox.Label>
              </Checkbox.Root>
            </Field.Root>
            <Separator className="my-5 border-gray-700" />
            <Field.Root className="py-5" invalid={!!errors.confirmationCode}>
              <Input
                type="text"
                {...register("confirmationCode", {
                  required: "Confirmation is required",
                  validate: (confirmationCode: string) =>
                    confirmationCode === CONFIRMATION_CODE || "Confirmation code does not match",
                })}
                placeholder="Enter code word to confirm"
              />
              {errors.confirmationCode && (
                <FormErrorMessage>{errors.confirmationCode.message}</FormErrorMessage>
              )}
            </Field.Root>
          </Dialog.Body>
        </div>

        <Dialog.Footer className="p-0">
          <Button
            className="mbe-2 inline-full"
            disabled={!isValid || isLoading}
            loading={isLoading}
            size="lg"
            type="submit"
            variant="warning"
          >
            Confirm
          </Button>
        </Dialog.Footer>
      </form>
    </FormProvider>
  );
};
