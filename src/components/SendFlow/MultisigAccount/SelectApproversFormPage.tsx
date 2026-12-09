import { FormLabel } from "../../FormLabel";
import { type ImplicitAccount } from "@amami/core";
import { contract, makeStorageJSON } from "@amami/multisig";
import { isValidImplicitPkh, parsePkh } from "@amami/tezos";
import { Button, Dialog, Field, IconButton, Input, InputGroup } from "@amami/components";

import { FormProvider, useFieldArray, useForm, useWatch } from "react-hook-form";

import { type FormValues } from "./FormValues";
import { SignTransactionFormPage } from "./SignTransactionFormPage";
import { TrashIcon } from "../../../assets/icons";
import { OwnedImplicitAccountsAutocomplete } from "../../AddressAutocomplete";
import { FormErrorMessage } from "../../FormErrorMessage";
import { ModalBackButton } from "../../ModalBackButton";
import { FormPageHeader } from "../FormPageHeader";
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
    getValues,
  } = form;
  const signersArray = useFieldArray({
    control,
    name: "signers",
    rules: { minLength: 1 },
  });

  const signPageExtraData = useWatch({ control }) as FormValues;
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

  return (
    <FormProvider {...form}>
      <Dialog.Positioner>
        <Dialog.Content>
          <ModalBackButton onClick={goBack} />

          <form onSubmit={handleSubmit(onSingleSubmit)}>
            <FormPageHeader
              subTitle="Select the participants of the contract and choose the minimum number of approvals."
              title="Select Approvers"
            />

            <Dialog.Body>
              {signersArray.fields.map((field, index) => {
                const error = errors.signers && errors.signers[index];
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
                const inputWidth = inputSize === "short" ? "368px" : "100%";
                return (
                  <Field.Root
                    className="mbe-2 inline-block"

                    key={field.id}
                    data-testid={`signer-input-${index}`}
                    invalid={!!error}
                    style={{ width: inputWidth }}
                  >
                    <OwnedImplicitAccountsAutocomplete
                      allowUnknown
                      inputName={`signers.${index}.val` as const}
                      label={label}
                      size={inputSize}

                      style={{ width: inputWidth }}
                      validate={signer => {
                        if (!isValidImplicitPkh(signer)) {
                          return "Signer must be valid TZ address";
                        }
                        const addresses = getValues("signers").map(s => s.val);
                        if (addresses.length > new Set(addresses).size) {
                          return "Duplicate approver";
                        }
                      }}
                    />
                    {signersCount > 1 && (
                      <IconButton
                        className="
                          absolute ms-93.5 -mbs-9 rounded-full bg-gray-500
                          block-6
                        "
                        aria-label="Remove"
                        data-testid={`remove-signer-${index}`}
                        onClick={() => signersArray.remove(index)}
                        size="xs"
                        variant="tertiary"
                      >
                        <TrashIcon className="
                          stroke-gray-300 block-3.5 inline-3
                        " />
                      </IconButton>
                    )}
                    {error && (
                      <FormErrorMessage data-testid={`signer-${index}-error`}>
                        {error.val?.message}
                      </FormErrorMessage>
                    )}
                  </Field.Root>
                );
              })}
              <Button
                className="ps-0"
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
            <Dialog.Footer>
              <Button
                className="inline-full"
                disabled={!isValid}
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
