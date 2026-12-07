import { type ExtendedPeerInfo } from "@tezos-x/octez.connect-wallet";
import { useBeaconPeers, useGetBeaconConnectionInfo, useRemoveBeaconPeer } from "@amami/state";
import { parsePkh } from "@amami/tezos";
import { AspectRatio, IconButton, Image, Separator } from "@amami/components";

import { capitalize } from "@amami/utils";
import { Fragment } from "react";

import { TrashIcon } from "../../assets/icons";
import { AddressPill } from "../../components/AddressPill/AddressPill";

/**
 * Component displaying a list of connected dApps.
 *
 * Loads dApps data from {@link useBeaconPeers} hook & zips it with generated dAppIds.
 */
export const BeaconPeers = () => {
  const { peers } = useBeaconPeers();

  if (peers.length === 0) {
    return (
      <div data-testid="beacon-peers-empty">
        <Separator />
        <p className="mbs-7.75 text-lg text-gray-400">Your dApps will appear here</p>
      </div>
    );
  }

  return (
    <div data-testid="beacon-peers">
      {peers.map(peerInfo => (
        <Fragment key={peerInfo.senderId}>
          <Separator />
          <PeerRow peerInfo={peerInfo} />
        </Fragment>
      ))}
    </div>
  );
};

/**
 * Component for displaying info about single connected dApp.
 *
 * @param peerInfo - peerInfo provided by beacon Api + computed dAppId.
 * @param onRemove - action for deleting dApp connection.
 */
const PeerRow = ({ peerInfo }: { peerInfo: ExtendedPeerInfo }) => {
  const removeBeaconPeer = useRemoveBeaconPeer();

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
          aria-label="Remove Peer"
          onClick={() => removeBeaconPeer(peerInfo)}
          size="xs"
          variant="circle"
        >
          <TrashIcon />
        </IconButton>
      </div>
    </div>
  );
};

/**
 * Component for displaying additional info about connection with a dApp.
 *
 * Displays {@link AddressPill} with a connected account and network type,
 * if information about the connection is stored in {@link beaconSlice}.
 *
 * @param peerInfo - peerInfo provided by beacon Api + computed dAppId.
 */
const StoredPeerInfo = ({ peerInfo }: { peerInfo: ExtendedPeerInfo }) => {
  const connectionInfo = useGetBeaconConnectionInfo(peerInfo.senderId);

  if (!connectionInfo) {
    return null;
  }
  return (
    <div className="flex">
      <AddressPill className="me-2.5" address={parsePkh(connectionInfo.accountPkh)} />
      <Separator className="me-2.5" orientation="vertical" />
      <p className="me-1 mbs-0.5 text-sm text-gray-450" style={{ fontWeight: 650 }}>
        Network:
      </p>
      <p className="mbs-0.5 text-sm text-white" data-testid="dapp-connection-network">
        {capitalize(connectionInfo.networkType)}
      </p>
    </div>
  );
};
