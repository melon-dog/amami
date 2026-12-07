import { Button, Checkbox, Dialog, useDynamicModalContext } from "@amami/components";
import { accountsActions, useAppDispatch } from "@amami/state";
import { useState } from "react";

import { WarningIcon } from "../../assets/icons";

export const SocialLoginWarningModal = () => {
  const { onClose } = useDynamicModalContext();
  const [isAgreed, setIsAgreed] = useState(false);
  const dispatch = useAppDispatch();

  const handleInform = () => {
    dispatch(
      accountsActions.setAlerts({
        key: "isSocialLoginWarningShown",
        value: true,
      })
    );
    onClose();
  };

  return (
    <Dialog.Positioner>
      <Dialog.Content>
        <Dialog.Header>
          <div className="
            flex flex-col items-center justify-center gap-4 text-center
          ">
            <WarningIcon className="stroke-gray-450 inline-5.5" />
            <h2 className="text-xl font-semibold">
              Important notice about your social account wallet
            </h2>
          </div>
        </Dialog.Header>
        <Dialog.Body className="mbs-6">
          <div className="flex flex-col items-center gap-4 text-center">
            <p className="text-base text-gray-400">
              Wallets created with social accounts depend on those accounts to function. Losing
              access to this social account will result in loosing the wallet. Enable two-factor
              authentication to protect your social accounts.
            </p>
            <Checkbox.Root
              className="mbs-4 text-gray-400"
              checked={isAgreed}
              onCheckedChange={e => setIsAgreed(e.checked === true)}
            >
              <Checkbox.HiddenInput />
              <Checkbox.Control>
                <Checkbox.Indicator />
              </Checkbox.Control>
              <Checkbox.Label>
                <p className="text-sm font-bold">I understand and accept the risks.</p>
              </Checkbox.Label>
            </Checkbox.Root>
          </div>
        </Dialog.Body>
        <Dialog.Footer>
          <Button className="inline-full" disabled={!isAgreed} onClick={handleInform} variant="primary">
            Continue
          </Button>
        </Dialog.Footer>
      </Dialog.Content>
    </Dialog.Positioner>
  );
};
