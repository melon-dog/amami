import { Button, Checkbox, Dialog, useDynamicModalActions } from "@amami/components";
import { type Account } from "@amami/core";

import { useForm, useWatch } from "react-hook-form";

import { FormPage } from "./FormPage";
import { WarningIcon } from "../../../assets/icons";

export const NoticeModal = ({ account }: { account: Account }) => {
  const { openWith } = useDynamicModalActions();
  const { control, setValue } = useForm<{ consent: boolean }>({
    mode: "onTouched",
    defaultValues: { consent: false },
  });

  const consent = useWatch({ control, name: "consent" });
  const isConsentGiven = !consent;

  return (
    <Dialog.Positioner>
      <Dialog.Content>
        <Dialog.Header>
          <Dialog.CloseTrigger aria-label="Close" />
          <div className="flex flex-col items-center justify-center gap-4">
            <WarningIcon className="stroke-gray-450 block-6 inline-6" />
            <h2 className="font-semibold">Disclaimer</h2>
          </div>
        </Dialog.Header>
        <Dialog.Body>
          <div className="flex flex-col items-center justify-center gap-8">
            <p className="mbs-2.5 text-center text-sm text-gray-400 inline-85">
              Staked balances are locked in your account until they are manually unstaked and
              finalized. You need to wait 4 cycles to finalize after an unstake.
            </p>

            <p className="text-center text-sm text-gray-400 inline-85">
              Staked funds are at risk. You might lose a portion of your stake if the chosen baker
              is slashed for not following Tezos consensus mechanism rules.
            </p>

            <Checkbox.Root
              className="
                rounded-lg bg-gray-600 px-12.5 py-6.25 font-semibold inline-full
              "
              onCheckedChange={event => setValue("consent", event.checked === true)}
            >
              <Checkbox.HiddenInput />
              <Checkbox.Control>
                <Checkbox.Indicator />
              </Checkbox.Control>
              <Checkbox.Label>I understand and accept the risks.</Checkbox.Label>
            </Checkbox.Root>

            <Button
              className="inline-full"
              disabled={isConsentGiven}
              onClick={() => openWith(<FormPage sender={account} />)}
              size="lg"
            >
              Continue
            </Button>
          </div>
        </Dialog.Body>
      </Dialog.Content>
    </Dialog.Positioner>
  );
};
