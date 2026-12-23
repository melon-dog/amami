import { HiddenAccountsDrawerBody } from "./HiddenAccountsDrawerBody";
import { SettingsDrawerCard } from "./SettingsDrawer";

export const HiddenAccountsDrawerCard = () => (
  <SettingsDrawerCard
    bodyProps={{ "data-testid": "drawer-body" }}
    left="Hidden accounts"
    title="Hidden accounts"
  >
    <HiddenAccountsDrawerBody />
  </SettingsDrawerCard>
);
