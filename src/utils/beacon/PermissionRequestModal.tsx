import {
  BeaconMessageType,
  type BeaconResponseInputMessage,
  type PermissionRequestOutput,
} from "@tezos-x/octez.connect-wallet";
import { Button, Dialog, Field, useDynamicModalActions } from "@amami/components";
import {
  WalletClient,
  useAddBeaconConnection,
  useAsyncActionHandler,
  useGetImplicitAccount,
} from "@amami/state";

import { capitalize } from "@amami/utils";
import { FormProvider, useForm } from "react-hook-form";

import { useToast } from "../../hooks/useToast";
import { OwnedImplicitAccountsAutocomplete } from "../../components/AddressAutocomplete";
import { DappInfoCard } from "./DappInfoCard";
import { PermissionRequestDetails } from "./PermissionRequestDetails";
import { PermissionScopeList } from "./PermissionScopeList";
import { beaconNetworkName } from "./beacon-network";

export const PermissionRequestModal = ({
  request,
  networkName,
}: {
  request: PermissionRequestOutput;
  networkName: string;
}) => {
  const addConnectionToBeaconSlice = useAddBeaconConnection();
  const getAccount = useGetImplicitAccount();
  const { close, goBack } = useDynamicModalActions();
  const { handleAsyncAction, isLoading } = useAsyncActionHandler();
  const toast = useToast();
  const form = useForm<{ address: string }>({
    mode: "onTouched",
  });
  const {
    getValues,
    formState: { errors, isValid },
  } = form;

  const grant = () =>
    handleAsyncAction(async () => {
      const account = getAccount(getValues().address);
      const response: BeaconResponseInputMessage = {
        type: BeaconMessageType.PermissionResponse,
        network: request.network,
        scopes: request.scopes,
        id: request.id,
        publicKey: account.pk,
        // TODO: update when we start supporting abstracted accounts
        walletType: "implicit",
      };

      await WalletClient.respond(response);

      addConnectionToBeaconSlice(
        request.senderId,
        account.address.pkh,
        request.network.type,
        networkName,
        request.scopes
      );
      toast({
        description: `${request.appMetadata.name} can now request signatures.`,
        status: "success",
        title: "dApp connected",
      });
    }).finally(goBack);

  return (
    <Dialog.Positioner>
      <Dialog.Content className="flex flex-col max-block-[calc(100vh-4rem)]">
        <Dialog.Header className="mbe-6 shrink-0">
          <h2 className="text-center text-2xl font-semibold">Permission Request</h2>
          <p className="mbs-2.5 text-center text-sm text-gray-400">
            {request.appMetadata.name} wants to connect to your wallet.
          </p>
        </Dialog.Header>
        <Dialog.CloseTrigger aria-label="Close" />
        <Dialog.Body
          className="flex-1 overflow-y-auto pe-2 min-block-0"
          data-testid="beacon-request-body"
        >
          <DappInfoCard
            icon={request.appMetadata.icon}
            name={request.appMetadata.name}
            networkName={capitalize(beaconNetworkName(request.network))}
          />

          <PermissionScopeList className="mbs-6" scopes={request.scopes} />

          <PermissionRequestDetails request={request} />
        </Dialog.Body>
        <div className="mbs-6 shrink-0">
          <FormProvider {...form}>
            <Field.Root invalid={!!errors.address}>
              <OwnedImplicitAccountsAutocomplete
                allowUnknown={false}
                inputName="address"
                label="Connect with"
                placeholder="Select an account"
                suggestionsPlacement="top"
              />
              {errors.address && <Field.ErrorText>{errors.address.message}</Field.ErrorText>}
            </Field.Root>
          </FormProvider>
        </div>
        <Dialog.Footer className="grid shrink-0 grid-cols-2 gap-3">
          <Button
            className="inline-full"
            disabled={isLoading}
            onClick={close}
            size="lg"
            variant="tertiary"
          >
            Cancel
          </Button>
          <Button
            className="inline-full"
            disabled={!isValid}
            loading={isLoading}
            loadingText="Allowing..."
            onClick={grant}
            size="lg"
          >
            Allow
          </Button>
        </Dialog.Footer>
      </Dialog.Content>
    </Dialog.Positioner>
  );
};
