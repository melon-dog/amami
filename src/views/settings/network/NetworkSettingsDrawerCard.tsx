import { NetworkSettingsDrawerBody } from "./NetworkSettingsDrawerBody";
import { SettingsDrawerCard } from "../SettingsDrawer";

export const NetworkSettingsDrawerCard = () => (
  <SettingsDrawerCard left="Network Settings" title="Network Settings">
    <NetworkSettingsDrawerBody />
  </SettingsDrawerCard>
);
