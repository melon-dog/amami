import { type ExtendedPeerInfo } from "@tezos-x/octez.connect-wallet";
import { useAsyncActionHandler, useRemoveBeaconPeer } from "@amami/state";
import { AspectRatio, IconButton, Image, useDynamicModalActions } from "@amami/components";

import { TrashIcon } from "../../assets/icons";
import { ConfirmationModal } from "../../components/ConfirmationModal";
import { useToast } from "../../hooks/useToast";
import { StoredPeerInfo } from "./StoredPeerInfo";

/**
 * Component for displaying info about a single connected dApp.
 *
 * @param peerInfo - peerInfo provided by the beacon Api + computed dAppId.
 */
export const PeerRow = ({ peerInfo }: { peerInfo: ExtendedPeerInfo }) => {
  const removeBeaconPeer = useRemoveBeaconPeer();
  const { openWith } = useDynamicModalActions();
  const { handleAsyncAction } = useAsyncActionHandler();
  const toast = useToast();

  const confirmRemove = () => {
    const description =
      `Are you sure you want to remove ${peerInfo.name}? ` +
      "It will lose access to your accounts and will need to request permission again.";

    void openWith(
      <ConfirmationModal
        buttonLabel="Remove dApp"
        description={description}
        onSubmit={() =>
          void handleAsyncAction(
            async () => {
              await removeBeaconPeer(peerInfo);
              toast({
                description: `${peerInfo.name} is no longer connected.`,
                status: "success",
                title: "dApp removed",
              });
            },
            { description: `Could not remove ${peerInfo.name}. Please try again.` }
          )
        }
        title="Remove dApp"
      />
    );
  };

  return (
    <div className="flex justify-between py-7.5 block-26.5" data-testid="peer-row">
      <div className="flex">
        <AspectRatio className="me-4 inline-12" ratio={1}>
          <Image className="inline-full" src={peerInfo.icon} />
        </AspectRatio>
        <div className="flex flex-col items-start justify-center">
          <h2 className="mbe-1.5 text-base font-semibold">{peerInfo.name}</h2>
          <StoredPeerInfo peerInfo={peerInfo} />
        </div>
      </div>
      <div className="flex items-center justify-center">
        <IconButton
          aria-label={`Remove ${peerInfo.name}`}
          onClick={confirmRemove}
          size="xs"
          variant="circle"
        >
          <TrashIcon />
        </IconButton>
      </div>
    </div>
  );
};

