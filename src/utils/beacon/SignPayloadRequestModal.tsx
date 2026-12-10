import {
  BeaconMessageType,
  type SignPayloadRequestOutput,
  type SignPayloadResponseInput,
} from "@tezos-x/octez.connect-wallet";
import { Dialog, Switch, useDynamicModalActions } from "@amami/components";
import { type ImplicitAccount, decodeBeaconPayload } from "@amami/core";
import { WalletClient } from "@amami/state";

import { type TezosToolkit } from "@taquito/taquito";
import { useState } from "react";
import { FormProvider, useForm } from "react-hook-form";

import { WarningIcon } from "../../assets/icons";
import { useToast } from "../../hooks/useToast";
import { JsonHighlight } from "../../components/AccountDrawer/JsonHighlight";
import { SignButton } from "../../components/SendFlow/SignButton";

const parseJsonPayload = (payload: string): object | null => {
  try {
    const parsed: unknown = JSON.parse(payload);

    return typeof parsed === "object" && parsed !== null ? parsed : null;
  } catch {
    return null;
  }
};

export const SignPayloadRequestModal = ({
  request,
  signer,
}: {
  request: SignPayloadRequestOutput;
  signer: ImplicitAccount;
}) => {
  const { goBack } = useDynamicModalActions();
  const toast = useToast();
  const form = useForm();
  const [showRaw, setShowRaw] = useState(false);

  const { result: parsedPayload, error: parsingError } = decodeBeaconPayload(
    request.payload,
    request.signingType
  );
  const jsonPayload = showRaw ? null : parseJsonPayload(parsedPayload);

  const sign = async (tezosToolkit: TezosToolkit) => {
    const result = await tezosToolkit.signer.sign(request.payload);

    const response: SignPayloadResponseInput = {
      type: BeaconMessageType.SignPayloadResponse,
      id: request.id,
      signingType: request.signingType,
      signature: result.prefixSig,
    };

    await WalletClient.respond(response);

    toast({
      description: "Successfully submitted Beacon operation",
      status: "success",
    });
    goBack();
  };

  return (
    <FormProvider {...form}>
      <Dialog.Positioner>
        <Dialog.Content>
          <Dialog.Header className="mbe-8 text-center">
            {`${request.appMetadata.name}/dApp Pairing Request`}
          </Dialog.Header>
          <Dialog.CloseTrigger aria-label="Close" />

          <Dialog.Body>
            <div className="mbe-3 flex justify-between">
              <h2 className="text-lg font-semibold">Payload</h2>

              {!parsingError && (
                <div className="flex items-center gap-1">
                  <p>Raw</p>
                  <Switch.Root checked={showRaw} onCheckedChange={() => setShowRaw(val => !val)}>
                    <Switch.HiddenInput />
                    <Switch.Control>
                      <Switch.Thumb />
                    </Switch.Control>
                  </Switch.Root>
                </div>
              )}
            </div>
            <div className="
              overflow-y-auto rounded-sm border border-gray-500 bg-gray-800
              p-3.75 max-block-75
            ">
              {jsonPayload ? (
                <pre className="text-base whitespace-pre-wrap text-gray-450">
                  <JsonHighlight json={JSON.stringify(jsonPayload, null, 2)} />
                </pre>
              ) : (
                <p className="text-base text-gray-450">
                  {showRaw ? request.payload : parsedPayload.trim()}
                </p>
              )}
            </div>
            {parsingError && (
              <div className="mbs-1 flex items-center gap-1">
                <WarningIcon className="block-3.75 inline-3.75" />
                <p className="text-xs" color="red">
                  Raw Payload. Parsing failed. Signing is disabled.
                </p>
              </div>
            )}
          </Dialog.Body>

          <Dialog.Footer className="flex justify-center p-[16px_0_0_0]">
            <SignButton
              isDisabled={!!parsingError}
              onSubmit={sign}
              signer={signer}
              text="Sign"
            />
          </Dialog.Footer>
        </Dialog.Content>
      </Dialog.Positioner>
    </FormProvider>
  );
};
