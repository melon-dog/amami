import {
  BeaconMessageType,
  type BeaconResponseInputMessage,
  type PermissionRequestOutput,
} from "@tezos-x/octez.connect-wallet";
import {
  Accordion,
  AspectRatio,
  Button,
  Dialog,
  Field,
  Image,
  useDynamicModalActions,
} from "@amami/components";
import {
  WalletClient,
  useAddBeaconConnection,
  useAsyncActionHandler,
  useGetImplicitAccount,
} from "@amami/state";

import { capitalize } from "@amami/utils";
import { FormProvider, useForm } from "react-hook-form";

import { JsValueWrap } from "../../components/AccountDrawer/JsValueWrap";
import { OwnedImplicitAccountsAutocomplete } from "../../components/AddressAutocomplete";

export const PermissionRequestModal = ({ request }: { request: PermissionRequestOutput }) => {
  const addConnectionToBeaconSlice = useAddBeaconConnection();
  const getAccount = useGetImplicitAccount();
  const { goBack } = useDynamicModalActions();
  const { handleAsyncAction } = useAsyncActionHandler();
  const form = useForm<{ address: string }>({
    mode: "onBlur",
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

      addConnectionToBeaconSlice(request.senderId, account.address.pkh, request.network.type);
    }).finally(goBack);

  return (
    <Dialog.Positioner>
      <Dialog.Content>
        <Dialog.Header className="mbe-6">
          <div className="flex items-center justify-center">Permission Request</div>
          <p className="mbs-2.5 text-center text-sm text-gray-400">
            {request.appMetadata.name} is requesting permission to sign this operation.
          </p>
        </Dialog.Header>
        <Dialog.CloseTrigger aria-label="Close" />
        <Dialog.Body data-testid="beacon-request-body">
          <div className="mbs-4 flex items-center rounded-sm bg-gray-800 p-3.75">
            <AspectRatio className="me-3 inline-15" ratio={1}>
              <Image className="rounded-sm" src={request.appMetadata.icon} />
            </AspectRatio>
            <h2 className="text-sm font-semibold">{request.appMetadata.name}</h2>
          </div>

          <div className="mbs-3 flex items-center justify-between">
            <div className="flex items-center gap-1">
              <p className="text-xs">Suspicious DApp? </p>
              <a
                className="text-[12px] underline"
                href="mailto:support@amami.jtez.xyz"
                rel="noopener noreferrer"
                target="_blank"
              >
                Report
              </a>
            </div>
            <div className="flex items-center justify-center">
              <h2 className="me-1 text-base font-semibold text-gray-450">Network:</h2>
              <p className="text-gray-400">{capitalize(request.network.type)}</p>
            </div>
          </div>

          <Accordion.Root className="mbs-4" collapsible={true}>
            <Accordion.Item className="rounded-lg border-0 bg-gray-800" value="item-0">
              <Accordion.ItemTrigger>
                <h2 className="my-2.5 flex-1 text-start text-base font-semibold">Request</h2>
                <Accordion.ItemIndicator />
              </Accordion.ItemTrigger>
              <Accordion.ItemContent>
                <Accordion.ItemBody>
                  <JsValueWrap className="overflow-auto max-block-62.5" value={request} />
                </Accordion.ItemBody>
              </Accordion.ItemContent>
            </Accordion.Item>
          </Accordion.Root>

          <FormProvider {...form}>
            <Field.Root className="mbs-6" invalid={!!errors.address}>
              <OwnedImplicitAccountsAutocomplete
                allowUnknown={false}
                inputName="address"
                label="Select Account"
              />
              {errors.address && <Field.ErrorText>{errors.address.message}</Field.ErrorText>}
            </Field.Root>
          </FormProvider>
        </Dialog.Body>
        <Dialog.Footer>
          <Button className="inline-full" disabled={!isValid} onClick={grant} size="lg">
            Allow
          </Button>
        </Dialog.Footer>
      </Dialog.Content>
    </Dialog.Positioner>
  );
};
