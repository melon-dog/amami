import { Button, ButtonLink, Dialog, useDynamicModalContext } from "@amami/components";
import { type Network } from "@amami/tezos";

import { useNavigate } from "react-router";

import { WindowLinkIcon } from "../../assets/icons/WindowLink";
import { safeExternalHref } from "../../utils/safe-external-href";

export const OperationResultActions = ({
  hash,
  network,
}: {
  hash: string;
  network: Network;
}) => {
  const { onClose } = useDynamicModalContext();
  const navigate = useNavigate();
  const tzktUrl = safeExternalHref(network.tzktExplorerUrl && `${network.tzktExplorerUrl}/${hash}`);

  return (
    <Dialog.Footer className="flex flex-col gap-2 pbs-4 inline-full">
      <Button
        className="inline-full"
        onClick={() => {
          void onClose();
          void navigate("/operations");
        }}
        size="lg"
      >
        See all Operations
      </Button>
      <ButtonLink
        className="inline-full"
        href={tzktUrl}
        rel="noopener noreferrer"
        rightIcon={<WindowLinkIcon stroke="currentcolor" />}
        size="lg"
        target="_blank"
        variant="tertiary"
      >
        View in TzKT
      </ButtonLink>
    </Dialog.Footer>
  );
};
