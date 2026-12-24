import { useBeaconPeers } from "@amami/state";
import { Separator } from "@amami/components";

import { Fragment } from "react";

import { PeerRow } from "./PeerRow";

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
        <p className="mbs-7.75 text-lg text-text-muted">Your dApps will appear here</p>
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
