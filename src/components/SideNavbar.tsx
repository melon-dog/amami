import { Separator } from "@amami/components";
import { useHiddenSections, useSelectedNetwork } from "@amami/state";

import { Link } from "react-router";

import { AppHeaderStrip } from "./AppHeaderStrip";
import { AppVersion } from "./AppVersion";
import { MakiLogo } from "./MakiLogo";
import { MAIN_NAV_ITEMS, NAV_PATHS, SECONDARY_NAV_ITEMS } from "./navigation";
import { NetworkSelector } from "./NetworkSelector";
import { SidebarMenuItem } from "./SidebarMenuItem";
import { StakedTotal, TotalBalance } from "./SidebarBalances";
import { UpdateAppButton } from "./UpdateAppButton";

export const SideNavbar = () => {
  const hiddenSections = useHiddenSections();
  const network = useSelectedNetwork();
  const isVisible = (to: string) => !hiddenSections.includes(to);

  return (
    <div
      className="
        flex flex-col border-e border-border bg-surface px-5 pbe-5 inline-59
      "
      data-testid="side-navbar"
    >
      <AppHeaderStrip topOffset={42}>
        <Link
          className="
            flex items-end gap-2.5 transition-opacity select-none block-9.5
            hover:opacity-80
          "
          to={NAV_PATHS.home}
        >
          <MakiLogo className="block-9.5 inline-9.5" />
          <p className="
            font-mono text-2xl leading-none font-light tracking-widest text-text
            uppercase
          ">
            Amami
          </p>
        </Link>
      </AppHeaderStrip>
      <div className="flex flex-1 flex-col justify-between">
        <div className="block-full">
          <UpdateAppButton />
          <div className="mbs-4 flex">
            <NetworkSelector />
          </div>
          <TotalBalance network={network.name} />
          <StakedTotal network={network.name} />
          <div className="mbs-4">
            {MAIN_NAV_ITEMS.filter(item => isVisible(item.to)).map(item => (
              <SidebarMenuItem
                className={item.className}
                icon={item.icon}
                key={item.to}
                label={item.label}
                to={item.to}
              />
            ))}
          </div>
        </div>
        <div>
          <Separator />
          {SECONDARY_NAV_ITEMS.filter(item => isVisible(item.to)).map(item => (
            <SidebarMenuItem
              className={item.className}
              icon={item.icon}
              key={item.to}
              label={item.label}
              to={item.to}
            />
          ))}
          <AppVersion className="mbs-6 text-start text-sm text-text-subtle" />
        </div>
      </div>
    </div>
  );
};
