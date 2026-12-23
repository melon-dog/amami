import { BeaconPeers } from "../../utils/beacon/BeaconPeers";
import { ConnectDAppSection } from "./ConnectDAppSection";
import { SettingsDrawerCard } from "./SettingsDrawer";

export const DAppsDrawerCard = () => (
  <SettingsDrawerCard bodyProps={{ "data-testid": "drawer-body" }} left="dApps" title="dApps">
    <div>
      <ConnectDAppSection />
      <div className="mbs-8">
        <BeaconPeers />
      </div>
    </div>
  </SettingsDrawerCard>
);
