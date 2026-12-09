import { FormLabel } from "../../FormLabel";
import { type Unstake } from "@amami/core";
import { type RawPkh, TEZ, TEZ_DECIMALS, parsePkh, tezToMutez } from "@amami/tezos";
import { Dialog, Field, Input, InputGroup } from "@amami/components";

import { BigNumber } from "bignumber.js";
import { FormProvider, useForm } from "react-hook-form";

import { SignPage } from "./SignPage";
import { TezTile } from "../../AssetTiles/TezTile";
import { FormErrorMessage } from "../../FormErrorMessage";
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

type FormValues = {
  sender: RawPkh;
  prettyAmount: string;
};

// TODO: test
export const FormPage = (props: FormPageProps<FormValues> & { stakedBalance: number }) => {
  const stakedBalance = props.stakedBalance;

  const openSignPage = useOpenSignPageFormAction({
    SignPage,
    signPageExtraData: { stakedBalance },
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
            <Dialog.Header className="mbe-8">
              <div className="flex items-center justify-center">
                <h2 className="font-semibold">Select amount</h2>
              </div>
              <Dialog.CloseTrigger aria-label="Close" />
            </Dialog.Header>
            <Dialog.Body>
              <FormLabel>Stake amount</FormLabel>
              <TezTile mutezAmount={stakedBalance} />

              <Field.Root className="mbs-6" invalid={!!errors.prettyAmount}>
                <FormLabel>Enter Amount</FormLabel>
                <InputGroup endElement={TEZ}>
                  <Input
                    disabled={isLoading}
                    step={getSmallestUnit(TEZ_DECIMALS)}
                    type="number"
                    {...register("prettyAmount", {
                      required: "Amount is required",
                      validate: value => {
                        if (tezToMutez(value).gt(BigNumber(stakedBalance))) {
                          return "Amount must be less than or equal to the staked balance";
                        }
                        return makeValidateDecimals(TEZ_DECIMALS)(value);
                      },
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

const toOperation = (formValues: FormValues): Unstake => ({
  type: "unstake",
  amount: tezToMutez(formValues.prettyAmount).toFixed(),
  sender: parsePkh(formValues.sender),
});
