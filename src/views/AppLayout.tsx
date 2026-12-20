import { useSelectedNetwork } from "@amami/state";
import { type PropsWithChildren } from "react";
import { Outlet } from "react-router";

import { MAINNET_GRADIENT, networkGradient } from "./web-ui";
import { BackupNotice } from "../components/BackupNotice";
import { SideNavbar } from "../components/SideNavbar";
import { PageSubtitleProvider, PageTopBar } from "../components/TopBar";
import { LocationSync } from "../components/useIsActiveNavItem";

const OTHER_NETWORK_GRADIENT = networkGradient("--color-network-glow");

export const AppLayout = ({ children }: PropsWithChildren) => {
  const network = useSelectedNetwork();
  const background =
    network.name === "mainnet" ? MAINNET_GRADIENT : OTHER_NETWORK_GRADIENT;

  return (
    <div className="flex block-screen">
      <LocationSync />
      <SideNavbar />
      <div
        className="
          relative flex flex-1 flex-col overflow-x-hidden px-6 block-full
        "
        data-testid="side-menu-content"
        style={{ background }}
      >
        <PageSubtitleProvider>
          <PageTopBar />
          <div className="flex flex-1 flex-col min-block-0">{children ?? <Outlet />}</div>
          <BackupNotice />
        </PageSubtitleProvider>
      </div>
    </div>
  );
};
