import { useSelectedNetwork } from "@amami/state";
import { type PropsWithChildren } from "react";
import { Outlet } from "react-router";

import { BackupNotice } from "../components/BackupNotice";
import { SideNavbar } from "../components/SideNavbar";
import { PageSubtitleProvider, PageTopBar } from "../components/TopBar";
import { LocationSync } from "../components/useIsActiveNavItem";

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
        style={{
          backgroundImage: isMainnet
            ? "radial-gradient(120% 60% at 50% 0%, color-mix(in srgb, var(--color-content-glow) 8%, transparent), transparent 70%)"
            : "radial-gradient(120% 60% at 50% 0%, color-mix(in srgb, var(--color-network-glow) 9%, transparent), transparent 70%)",
        }}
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
