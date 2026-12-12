import { FormLabel } from "../../FormLabel";
import { type ImplicitAccount } from "@amami/core";
import { contract, makeStorageJSON } from "@amami/multisig";
import { isValidImplicitPkh, parsePkh } from "@amami/tezos";
import { Button, Dialog, Field, IconButton, Input, InputGroup } from "@amami/components";

import { useMemo } from "react";
import { FormProvider, useFieldArray, useForm, useWatch } from "react-hook-form";

import { type FormValues } from "./FormValues";
import { getDuplicateSignerIndices } from "./getDuplicateSignerIndices";
import { SignTransactionFormPage } from "./SignTransactionFormPage";
import { KeyIcon, TrashIcon } from "../../../assets/icons";
import { OwnedImplicitAccountsAutocomplete } from "../../AddressAutocomplete";
import { FormErrorMessage } from "../../FormErrorMessage";
import { ModalBackButton } from "../../ModalBackButton";
import { FlowPageHeading } from "../FormPageHeader";
import {
  useHandleOnSubmitFormActions,
  useOpenSignPageFormAction,
} from "../onSubmitFormActionHooks";
import { type FormPageProps, formDefaultValues } from "../utils";

const toOperation = (formValues: FormValues) => ({
  type: "contract_origination" as const,
  sender: parsePkh(formValues.sender),
  code: contract,
  storage: makeStorageJSON(
    formValues.sender,
    formValues.signers.map(s => s.val),
    String(formValues.threshold)
  ),
});

export const SelectApproversFormPage = (
  props: FormPageProps<FormValues> & {
    sender: ImplicitAccount;
    goBack: () => void;
  }
) => {
  const { goBack, sender, ...formValues } = props;
  const form = useForm<FormValues>({
    mode: "onTouched",
    defaultValues: {
      sender: sender.address.pkh,
      signers: [{ val: "" }],
      threshold: 1,
      ...formDefaultValues(formValues),
    },
  });

  const {
    formState: { errors, isValid },
    control,
    register,
    handleSubmit,
  } = form;
  const signersArray = useFieldArray({
    control,
    name: "signers",
    rules: { minLength: 1 },
  });

  const signPageExtraData = useWatch({ control }) as FormValues;
  const duplicateSignerIndices = useMemo(
    () => getDuplicateSignerIndices(signPageExtraData.signers),
    [signPageExtraData.signers]
  );
  const signersCount = signersArray.fields.length;

  const openSignPage = useOpenSignPageFormAction({
    SignPage: SignTransactionFormPage,
    signPageExtraData,
    FormPage: SelectApproversFormPage,
    defaultFormPageProps: props,
    toOperation,
  });
  const {
    onFormSubmitActionHandlers: [onSingleSubmit],
    isLoading,
  } = useHandleOnSubmitFormActions([openSignPage]);

  const onSubmit = (values: FormValues) => {
    if (getDuplicateSignerIndices(values.signers).size > 0) {
      return;
    }

    return onSingleSubmit(values);
  };

  return (
    <FormProvider {...form}>
      <Dialog.Positioner>
        <Dialog.Content className="flex flex-col max-block-[calc(100vh-4rem)]">
          <ModalBackButton onClick={goBack} />

          <form className="flex flex-1 flex-col min-block-0" onSubmit={handleSubmit(onSubmit)}>
            <div className="shrink-0">
              <FlowPageHeading
                icon={<KeyIcon />}
                subTitle="Select the participants of the contract and choose the minimum number of approvals."
                title="Select Approvers"
              />
            </div>
            <Dialog.CloseTrigger aria-label="Close" />

            <Dialog.Body className="
              flex-1 overflow-x-hidden overflow-y-auto pe-2 min-block-0
            ">
              {signersArray.fields.map((field, index) => {
                const fieldError = errors.signers?.[index]?.val?.message;
                const duplicateError = duplicateSignerIndices.has(index)
                  ? "Duplicate approver"
                  : undefined;
                const errorMessage = duplicateError ?? fieldError;
                const number = index + 1;
                const lastTwo = number % 100;
                const lastDigit = number % 10;
                const suffix =
                  lastTwo >= 11 && lastTwo <= 13
                    ? "th"
                    : lastDigit === 1
                      ? "st"
                      : lastDigit === 2
                        ? "nd"
                        : lastDigit === 3
                          ? "rd"
                          : "th";
                const ordinal = `${number}${suffix}`;
                const label = `${index === 0 ? "Select " : ""}${ordinal} approver`;
                const inputSize = signersCount > 1 ? "short" : "default";
                return (
                  <Field.Root
                    className="mbe-2"
                    key={field.id}
                    data-testid={`signer-input-${index}`}
                    invalid={!!errorMessage}
                  >
                    <div className="flex items-end gap-3">
                      <div className="flex-1 min-inline-0">
                        <OwnedImplicitAccountsAutocomplete
                          allowUnknown
                          inputName={`signers.${index}.val` as const}
                          label={label}
                          size={inputSize}
                          suggestionsPlacement="auto"
                          style={{ width: "100%" }}
                          validate={signer =>
                            isValidImplicitPkh(signer)
                              ? undefined
                              : "Signer must be valid TZ address"
                          }
                        />
                      </div>
                      {signersCount > 1 && (
                        <IconButton
                          className="mbs-6 shrink-0 block-12 inline-6"
                          aria-label="Remove"
                          data-testid={`remove-signer-${index}`}
                          onClick={() => signersArray.remove(index)}
                          variant="unstyled"
                        >
                          <TrashIcon className="
                            stroke-gray-300 block-6 inline-6
                          " />
                        </IconButton>
                      )}
                    </div>
                    {errorMessage && (
                      <FormErrorMessage data-testid={`signer-${index}-error`}>
                        {errorMessage}
                      </FormErrorMessage>
                    )}
                  </Field.Root>
                );
              })}
              <Button
                className="block ps-0"
                onClick={() => signersArray.append({ val: "" })}
                variant="specialCTA"
              >
                + Add Approver
              </Button>

              <Field.Root className="mbs-6" invalid={!!errors.threshold}>
                <FormLabel className="inline">
                  Min No. of approvals:
                  <InputGroup className="ms-2.5 inline">
                    <Input
                      data-testid="threshold-input"
                      step={1}
                      type="number"
                      {...register("threshold", {
                        valueAsNumber: true,
                        required: "No. of approvals is required",
                        max: {
                          value: signersCount,
                          message: `Max no. of approvals is ${signersCount}`,
                        },
                        min: {
                          value: 1,
                          message: "Min no. of approvals is 1",
                        },
                      })}
                      className="text-white inline-15"
                    />
                  </InputGroup>
                </FormLabel>
                <p className="inline" data-testid="max-signers">
                  out of {signersCount}
                </p>
                {errors.threshold && (
                  <FormErrorMessage data-testid="threshold-error">
                    {errors.threshold.message}
                  </FormErrorMessage>
                )}
              </Field.Root>
            </Dialog.Body>
            <Dialog.Footer className="shrink-0">
              <Button
                className="inline-full"
                disabled={!isValid || duplicateSignerIndices.size > 0}
                loading={isLoading}
                size="lg"
                type="submit"
              >
                Review
              </Button>
            </Dialog.Footer>
          </form>
        </Dialog.Content>
      </Dialog.Positioner>
    </FormProvider>
  );
};
