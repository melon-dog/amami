import { AccountListWithDrawer } from "./AccountListWithDrawer";

export const HomeView = () => (
  <div className="flex flex-1 flex-col min-block-0">
    <div className="me-3 flex flex-1 flex-col pbe-3 min-block-0">
      <div className="flex-1 overflow-hidden rounded-lg min-block-0">
        <AccountListWithDrawer />
      </div>
    </div>
  </div>
);
