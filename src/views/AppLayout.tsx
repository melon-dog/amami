import { useSelectedNetwork } from "@amami/state";
import { type PropsWithChildren } from "react";
import { Outlet } from "react-router";

import { SideNavbar } from "../components/SideNavbar";
import { PageSubtitleProvider, PageTopBar } from "../components/TopBar";
import { LocationSync } from "../components/useIsActiveNavItem";

const gradient = (rgb: string) =>
  `linear-gradient(180deg, rgba(${rgb}, 0.35) -41.53%, rgba(${rgb}, 0.00) 34.71%)`;

const MAINNET_GRADIENT = gradient("0, 231, 182");
const OTHER_NETWORK_GRADIENT = gradient("168, 85, 247");

export const AppLayout = ({ children }: PropsWithChildren) => {
  const network = useSelectedNetwork();
  const background =
    network.name === "mainnet" ? MAINNET_GRADIENT : OTHER_NETWORK_GRADIENT;

  return (
    <div className="flex block-screen">
      <LocationSync />
      <SideNavbar />
      <div
        className="flex flex-1 flex-col overflow-x-hidden px-6 block-full"
        data-testid="side-menu-content"
        style={{ background }}
      >
        <PageSubtitleProvider>
          <PageTopBar />
          <div className="flex flex-1 flex-col min-block-0">{children ?? <Outlet />}</div>
        </PageSubtitleProvider>
      </div>
    </div>
  );
};
