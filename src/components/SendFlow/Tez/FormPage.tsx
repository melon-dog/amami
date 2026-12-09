import { FormLabel } from "../../FormLabel";
import { type TezTransfer } from "@amami/core";
import { type RawPkh, TEZ, TEZ_DECIMALS, parsePkh, tezToMutez } from "@amami/tezos";
import { Dialog, Field, Input, InputGroup } from "@amami/components";

import { FormProvider, useForm } from "react-hook-form";

import { SignPage } from "./SignPage";
import { KnownAccountsAutocomplete, OwnedAccountsAutocomplete } from "../../AddressAutocomplete";
import { FormErrorMessage } from "../../FormErrorMessage";
import { FormPageHeader } from "../FormPageHeader";
import {
  useAddToBatchFormAction,
  useHandleOnSubmitFormActions,
  useOpenSignPageFormAction,
} from "../onSubmitFormActionHooks";
import {
  type FormPageProps,
  FormSubmitButtons,
  formDefaultValues,
  getSmallestUnit,
  makeValidateDecimals,
} from "../utils";

export type FormValues = {
  sender: RawPkh;
  recipient: RawPkh;
  prettyAmount: string;
};

export const FormPage = ({
  showPreview = true,
  ...props
}: FormPageProps<FormValues> & { showPreview?: boolean }) => {
  const openSignPage = useOpenSignPageFormAction({
    SignPage,
    signPageExtraData: undefined,
    FormPage,
    defaultFormPageProps: props,
    toOperation,
  });

  const addToBatch = useAddToBatchFormAction(toOperation);

  const {
    onFormSubmitActionHandlers: [onSingleSubmit, onBatchSubmit],
    isLoading,
  } = useHandleOnSubmitFormActions([openSignPage, addToBatch]);

  const form = useForm<FormValues>({
    mode: "onTouched",
    defaultValues: formDefaultValues(props),
  });
  const {
    formState: { isValid, errors },
    register,
    handleSubmit,
  } = form;

  return (
    <FormProvider {...form}>
      <Dialog.Positioner>
        <Dialog.Content>
          <form>
            <FormPageHeader />
            <Dialog.Body>
              <Field.Root invalid={!!errors.prettyAmount}>
                <FormLabel>Amount</FormLabel>

                <InputGroup endElement={TEZ}>
                  <Input
                    disabled={isLoading}
                    step={getSmallestUnit(TEZ_DECIMALS)}
                    type="number"
                    {...register("prettyAmount", {
                      required: "Amount is required",
                      validate: makeValidateDecimals(TEZ_DECIMALS),
                    })}
                    placeholder="0.000000"
                  />
                </InputGroup>
                {errors.prettyAmount && (
                  <FormErrorMessage data-testid="amount-error">
                    {errors.prettyAmount.message}
                  </FormErrorMessage>
                )}
              </Field.Root>

              <Field.Root className="mbs-6" invalid={!!errors.sender}>
                <OwnedAccountsAutocomplete
                  allowUnknown={false}
                  inputName="sender"
                  isDisabled={!!props.sender}
                  label="From"
                />
                {errors.sender && (
                  <FormErrorMessage data-testid="from-error">
                    {errors.sender.message}
                  </FormErrorMessage>
                )}
              </Field.Root>
              <Field.Root className="mbs-6" invalid={!!errors.recipient}>
                <KnownAccountsAutocomplete allowUnknown inputName="recipient" label="To" />
                {errors.recipient && (
                  <FormErrorMessage data-testid="recipient-error">
                    {errors.recipient.message}
                  </FormErrorMessage>
                )}
              </Field.Root>
            </Dialog.Body>
            <Dialog.Footer>
              <FormSubmitButtons
                isLoading={isLoading}
                isValid={isValid}
                onAddToBatch={handleSubmit(onBatchSubmit)}
                onSingleSubmit={handleSubmit(onSingleSubmit)}
                showPreview={showPreview}
              />
            </Dialog.Footer>
          </form>
        </Dialog.Content>
      </Dialog.Positioner>
    </FormProvider>
  );
};

const toOperation = (formValues: FormValues): TezTransfer => ({
  type: "tez",
  amount: tezToMutez(formValues.prettyAmount).toFixed(),
  recipient: parsePkh(formValues.recipient),
});
