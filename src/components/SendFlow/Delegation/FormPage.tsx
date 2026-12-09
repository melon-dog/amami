import { type Delegation } from "@amami/core";
import { type RawPkh, parseImplicitPkh, parsePkh } from "@amami/tezos";
import { Dialog, Field } from "@amami/components";

import { FormProvider, useForm } from "react-hook-form";

import { SignPage } from "./SignPage";
import { BakersAutocomplete, OwnedAccountsAutocomplete } from "../../AddressAutocomplete";
import { FormErrorMessage } from "../../FormErrorMessage";
import { HeaderWrapper } from "../FormPageHeader";
import {
  useAddToBatchFormAction,
  useHandleOnSubmitFormActions,
  useOpenSignPageFormAction,
} from "../onSubmitFormActionHooks";
import { type FormPageProps, FormSubmitButtons, formDefaultValues } from "../utils";

export type FormValues = {
  sender: RawPkh;
  baker: RawPkh;
};

export const FormPage = (props: FormPageProps<FormValues>) => {
  const baker = props.form?.baker;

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
    handleSubmit,
  } = form;

  return (
    <FormProvider {...form}>
      <Dialog.Positioner>
        <Dialog.Content>
          <form data-testid="delegate-form">
            <HeaderWrapper>
              <p className="text-2xl font-semibold">{baker ? "Change Baker" : "Delegate"}</p>
              <Dialog.CloseTrigger aria-label="Close" />
            </HeaderWrapper>

            <Dialog.Body>
              <Field.Root invalid={!!errors.sender}>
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

              <Field.Root className="mbs-6" data-testid="baker" invalid={!!errors.baker}>
                <BakersAutocomplete allowUnknown inputName="baker" label="Baker" />
                {errors.baker && <FormErrorMessage>{errors.baker.message}</FormErrorMessage>}
              </Field.Root>
            </Dialog.Body>
            <Dialog.Footer>
              <FormSubmitButtons
                isLoading={isLoading}
                isValid={isValid}
                onAddToBatch={handleSubmit(onBatchSubmit)}
                onSingleSubmit={handleSubmit(onSingleSubmit)}
              />
            </Dialog.Footer>
          </form>
        </Dialog.Content>
      </Dialog.Positioner>
    </FormProvider>
  );
};

const toOperation = (formValues: FormValues): Delegation => ({
  type: "delegation",
  sender: parsePkh(formValues.sender),
  recipient: parseImplicitPkh(formValues.baker),
});
