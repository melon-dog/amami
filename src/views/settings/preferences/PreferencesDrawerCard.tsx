import { PreferencesDrawerBody } from "./PreferencesDrawerBody";
import { SettingsDrawerCard } from "../SettingsDrawer";

export const PreferencesDrawerCard = () => (
  <SettingsDrawerCard left="Preferences" title="Preferences">
    <PreferencesDrawerBody />
  </SettingsDrawerCard>
);
