import { FormLabel } from "../../FormLabel";
import { type FA2Transfer, type NFTBalance } from "@amami/core";
import { type RawPkh, parseContractPkh, parsePkh } from "@amami/tezos";
import { Dialog, Field, Input, InputGroup } from "@amami/components";

import { FormProvider, useForm } from "react-hook-form";

import { SignPage } from "./SignPage";
import { ArrowDownIcon } from "../../../assets/icons";
import { KnownAccountsAutocomplete, OwnedAccountsAutocomplete } from "../../AddressAutocomplete";
import { FormErrorMessage } from "../../FormErrorMessage";
import { FormPageHeader } from "../FormPageHeader";
import {
  useAddToBatchFormAction,
  useHandleOnSubmitFormActions,
  useOpenSignPageFormAction,
} from "../onSubmitFormActionHooks";
import { SendNFTRecapTile } from "../SendNFTRecapTile";
import { type FormPagePropsWithSender, FormSubmitButtons, formDefaultValues } from "../utils";

export type FormValues = {
  quantity: number;
  sender: RawPkh;
  recipient: RawPkh;
};

export const FormPage = (props: FormPagePropsWithSender<FormValues> & { nft: NFTBalance }) => {
  const { nft } = props;

  const openSignPage = useOpenSignPageFormAction({
    SignPage,
    signPageExtraData: { nft },
    FormPage,
    defaultFormPageProps: props,
    toOperation: toOperation(nft),
  });

  const addToBatch = useAddToBatchFormAction(toOperation(nft));

  const {
    onFormSubmitActionHandlers: [onSingleSubmit, onBatchSubmit],
    isLoading,
  } = useHandleOnSubmitFormActions([openSignPage, addToBatch]);

  const form = useForm<FormValues>({
    mode: "onTouched",
    defaultValues: { quantity: 1, ...formDefaultValues(props) },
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
            <FormPageHeader showNetwork={true} />
            <Dialog.Body>
              <div className="mbe-3 flex">
                <SendNFTRecapTile nft={props.nft} />
              </div>
              <div className="flex items-center">
                <h2 className="me-1 text-sm font-semibold text-gray-450">Owned:</h2>
                <p className="text-sm text-gray-400" data-testid="nft-owned">
                  {nft.balance}
                </p>
              </div>

              <Field.Root className="mbs-6" invalid={!!errors.quantity}>
                <FormLabel>
                  <div className="flex items-center">
                    <h2 className="me-2 text-base font-semibold">Quantity:</h2>
                    <div className="flex items-center">
                      <InputGroup className="inline-18.75">
                        <Input
                          data-testid="quantity-input"
                          step={1}
                          type="number"
                          {...register("quantity", {
                            required: "Quantity is required",
                            max: {
                              value: nft.balance,
                              message: `Max quantity is ${nft.balance}`,
                            },
                            min: {
                              value: 1,
                              message: "Min quantity is 1",
                            },
                          })}
                          className="text-white inline-15"
                        />
                      </InputGroup>
                      <p data-testid="out-of-nft">out of {nft.balance}</p>
                    </div>
                  </div>
                </FormLabel>
                {errors.quantity && (
                  <FormErrorMessage data-testid="quantity-error">
                    {errors.quantity.message}
                  </FormErrorMessage>
                )}
              </Field.Root>

              <Field.Root className="mbs-4" invalid={!!errors.sender}>
                <OwnedAccountsAutocomplete
                  allowUnknown={false}
                  inputName="sender"
                  isDisabled
                  label="From"
                  labelSize="sm"
                  showFullAddress={true}
                />
                {errors.sender && (
                  <FormErrorMessage data-testid="from-error">
                    {errors.sender.message}
                  </FormErrorMessage>
                )}
              </Field.Root>

              <div aria-hidden="true" className="flex justify-center py-1">
                <ArrowDownIcon className="text-gray-450 block-4 inline-4" />
              </div>
              <Field.Root className="mbs-2" invalid={!!errors.recipient}>
                <KnownAccountsAutocomplete
                  allowUnknown
                  inputName="recipient"
                  label="To"
                  labelSize="sm"
                  showFullAddress={true}
                />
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
              />
            </Dialog.Footer>
          </form>
        </Dialog.Content>
      </Dialog.Positioner>
    </FormProvider>
  );
};

const toOperation =
  (nft: NFTBalance) =>
    (formValues: FormValues): FA2Transfer => ({
      type: "fa2",
      sender: parsePkh(formValues.sender),
      recipient: parsePkh(formValues.recipient),
      contract: parseContractPkh(nft.contract),
      tokenId: nft.tokenId,
      amount: formValues.quantity.toString(), // We assume NFT has 0 decimals
    });
