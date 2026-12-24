import { type ExtendedPeerInfo } from "@tezos-x/octez.connect-wallet";
import { useGetBeaconConnectionInfo } from "@amami/state";
import { parsePkh } from "@amami/tezos";
import { Separator } from "@amami/components";
import { capitalize } from "@amami/utils";

import { AddressPill } from "../../components/AddressPill/AddressPill";

/**
 * Component for displaying additional info about connection with a dApp.
 *
 * Displays {@link AddressPill} with a connected account and network type,
 * if information about the connection is stored in {@link beaconSlice}.
 *
 * @param peerInfo - peerInfo provided by beacon Api + computed dAppId.
 */
export const StoredPeerInfo = ({ peerInfo }: { peerInfo: ExtendedPeerInfo }) => {
  const connectionInfo = useGetBeaconConnectionInfo(peerInfo.senderId);

  if (!connectionInfo) {
    return null;
  }
  return (
    <div className="flex">
      <AddressPill className="me-2.5" address={parsePkh(connectionInfo.accountPkh)} />
      <Separator className="me-2.5" orientation="vertical" />
      <p className="me-1 mbs-0.5 text-sm text-text-subtle" style={{ fontWeight: 650 }}>
        Network:
      </p>
      <p className="mbs-0.5 text-sm text-text" data-testid="dapp-connection-network">
        {capitalize(connectionInfo.networkType)}
      </p>
    </div>
  );
};
