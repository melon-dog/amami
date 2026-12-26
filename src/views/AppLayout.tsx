import { useSelectedNetwork } from "@amami/state";
import { type PropsWithChildren } from "react";
import { Outlet } from "react-router";

import { BackupNotice } from "../components/BackupNotice";
import { SideNavbar } from "../components/SideNavbar";
import { PageTopBar } from "../components/TopBar";
import { LocationSync } from "../components/useIsActiveNavItem";
import { CONTENT_GLOW, NETWORK_GLOW } from "./web-ui";

export const AppLayout = ({ children }: PropsWithChildren) => {
  const network = useSelectedNetwork();
  const isMainnet = network.name === "mainnet";

  return (
    <div className="flex block-screen">
      <LocationSync />
      <SideNavbar />
      <div
        className="
          relative flex flex-1 flex-col overflow-x-hidden bg-surface px-6
          block-full
        "
        data-testid="side-menu-content"
        style={{ backgroundImage: isMainnet ? CONTENT_GLOW : NETWORK_GLOW }}
      >
        <PageTopBar />
        <div className="flex flex-1 flex-col min-block-0">{children ?? <Outlet />}</div>
        <BackupNotice />
      </div>
    </div>
  );
};
