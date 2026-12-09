import { FormLabel } from "../../../components/FormLabel";
import {
  Button,
  Dialog,
  Field,
  Input,
  getNetworkValidationScheme,
  useDynamicModalContext,
} from "@amami/components";
import { networksActions, useAvailableNetworks } from "@amami/state";
import { type Network } from "@amami/tezos";

import { useForm } from "react-hook-form";
import { useDispatch } from "react-redux";

import { FormErrorMessage } from "../../../components/FormErrorMessage";
import { zodResolver } from "../../../utils/zodResolver";

const removeTrailingSlashes = (url: string) => url.replace(/\/+$/g, "");

type NetworkFormValues = {
  name: string | undefined;
  rpcUrl: string;
  tzktApiUrl: string;
  tzktExplorerUrl: string;
  buyTezUrl: string;
};

export const UpsertNetworkModal = ({ network }: { network?: Network }) => {
  const mode = network ? "edit" : "create";

  const { onClose } = useDynamicModalContext();
  const dispatch = useDispatch();
  const availableNetworks = useAvailableNetworks();

  const {
    formState: { errors, isValid },
    register,
    handleSubmit,
  } = useForm<NetworkFormValues>({
    mode: "onTouched",
    defaultValues: network as unknown as NetworkFormValues | undefined,
    resolver: zodResolver(getNetworkValidationScheme(availableNetworks, network)),
  });

  const onSubmit = (values: NetworkFormValues) => {
    const name = values.name ?? network?.name;
    if (!name) {
      return;
    }
    dispatch(networksActions.upsertNetwork({ ...values, name }));
    onClose();
  };

  return (
    <Dialog.Positioner>
      <Dialog.Content>
        <form onSubmit={handleSubmit(onSubmit)}>
          <Dialog.Header className="text-center">
            {mode === "edit" ? "Edit" : "Add"} Network
            <Dialog.CloseTrigger aria-label="Close" />
          </Dialog.Header>
          <Dialog.Body>
            {mode === "create" && (
              <Field.Root className="mbs-8 mbe-6" invalid={!!errors.name}>
                <FormLabel>Name</FormLabel>
                <Input
                  placeholder="mainnet"
                  {...register("name", {
                    setValueAs: removeTrailingSlashes,
                  })}
                />
                {errors.name && <FormErrorMessage>{errors.name.message}</FormErrorMessage>}
              </Field.Root>
            )}
            <Field.Root className="mbe-6" invalid={!!errors.rpcUrl}>
              <FormLabel>RPC URL</FormLabel>
              <Input
                placeholder="https://prod.tcinfra.net/rpc/mainnet"
                {...register("rpcUrl", {
                  setValueAs: removeTrailingSlashes,
                })}
              />
              {errors.rpcUrl && <FormErrorMessage>{errors.rpcUrl.message}</FormErrorMessage>}
            </Field.Root>
            <Field.Root className="mbe-6" invalid={!!errors.tzktApiUrl}>
              <FormLabel>Tzkt API URL</FormLabel>
              <Input
                placeholder="https://api.shadownet.tzkt.io"
                {...register("tzktApiUrl", {
                  setValueAs: removeTrailingSlashes,
                })}
              />
              {errors.tzktApiUrl && (
                <FormErrorMessage>{errors.tzktApiUrl.message}</FormErrorMessage>
              )}
            </Field.Root>
            <Field.Root className="mbe-6" invalid={!!errors.tzktExplorerUrl}>
              <FormLabel>Tzkt Explorer URL</FormLabel>
              <Input
                placeholder="https://shadownet.tzkt.io"
                {...register("tzktExplorerUrl", {
                  setValueAs: removeTrailingSlashes,
                })}
              />
              {errors.tzktExplorerUrl && (
                <FormErrorMessage>{errors.tzktExplorerUrl.message}</FormErrorMessage>
              )}
            </Field.Root>

            <Field.Root invalid={!!errors.buyTezUrl}>
              <FormLabel>Buy tez URL</FormLabel>
              <Input
                placeholder="https://faucet.shadownet.teztnets.com"
                {...register("buyTezUrl")}
              />
              {errors.buyTezUrl && <FormErrorMessage>{errors.buyTezUrl.message}</FormErrorMessage>}
            </Field.Root>
            <Dialog.Footer>
              <Button className="inline-full" disabled={!isValid} onClick={() => { }} type="submit">
                {mode === "edit" ? "Save changes" : "Add network"}
              </Button>
            </Dialog.Footer>
          </Dialog.Body>
        </form>
      </Dialog.Content>
    </Dialog.Positioner>
  );
};
