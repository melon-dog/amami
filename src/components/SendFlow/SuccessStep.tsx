import { Button, Dialog, useDynamicModalContext } from "@amami/components";
import { useSelectedNetwork } from "@amami/state";

import { Link, useNavigate } from "react-router";

import { WindowLinkIcon } from "../../assets/icons/WindowLink";

export const SuccessStep = ({ hash }: { hash: string }) => {
  const network = useSelectedNetwork();
  const tzktUrl = `${network.tzktExplorerUrl}/${hash}`;
  const { onClose } = useDynamicModalContext();
  const navigate = useNavigate();

  return (
    <Dialog.Positioner>
      <Dialog.Content className="py-5">
        <Dialog.CloseTrigger aria-label="Close" />
        <Dialog.Header className="text-center">
          <h2 className="font-semibold">Operation Submitted</h2>
        </Dialog.Header>
        <Dialog.Body>
          <div className="mbs-2.5 flex justify-center">
            <p className="text-center text-sm" color="text.dark">
              You can follow this operation's progress in the Operations section. It may take up to
              30 seconds to appear.
            </p>
          </div>
        </Dialog.Body>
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
      </Dialog.Content>
    </Dialog.Positioner>
  );
};
