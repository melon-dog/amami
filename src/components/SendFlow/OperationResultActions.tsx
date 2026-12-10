import { Button, Dialog, useDynamicModalContext } from "@amami/components";
import { type Network } from "@amami/tezos";

import { Link, useNavigate } from "react-router";

import { WindowLinkIcon } from "../../assets/icons/WindowLink";

export const OperationResultActions = ({
  hash,
  network,
}: {
  hash: string;
  network: Network;
}) => {
  const { onClose } = useDynamicModalContext();
  const navigate = useNavigate();
  const tzktUrl = `${network.tzktExplorerUrl}/${hash}`;

  return (
    <Dialog.Footer className="flex-col justify-center inline-full">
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
      <Link rel="noopener noreferrer" target="_blank" to={tzktUrl}>
        <div className="mbs-6 flex items-center">
          <Button variant="CTAWithIcon">
            <p className="me-1">View in TzKT</p>
            <WindowLinkIcon stroke="currentcolor" />
          </Button>
        </div>
      </Link>
    </Dialog.Footer>
  );
};
