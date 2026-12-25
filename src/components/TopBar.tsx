import { Button, useDynamicModalActions } from "@amami/components";

import { memo, useEffect } from "react";
import { useLocation } from "react-router";

import { AppHeaderStrip } from "./AppHeaderStrip";
import { useOpenBuyTez } from "./BuyTez/useOpenBuyTez";
import { FormPage as SendTezForm } from "./SendFlow/Tez/FormPage";
import { getNavItemLabel } from "./navigation";
import { setPageSubtitle, usePageSubtitleValue } from "./page-subtitle";
import { UpdateButton } from "./TopBarUpdate";

const TopBarActions = memo(function TopBarActions() {
  const { openWith } = useDynamicModalActions();
  const openBuyTez = useOpenBuyTez();

  return (
    <>
      <Button className="opacity-90" onClick={openBuyTez} variant="secondary">
        Buy Tez
      </Button>
      <Button className="ms-4" onClick={() => openWith(<SendTezForm />)}>
        Send
      </Button>
    </>
  );
});

export const TopBar = ({ title, subtitle }: { title: string; subtitle?: string }) => (
  <AppHeaderStrip topOffset={20}>
    <div className="flex items-center justify-between block-22">
      <div className="flex items-end">
        <h2 className="me-1.5 text-xl font-semibold">{title}</h2>
        <p className="text-xs text-text-muted" data-testid="nft-total-amount">
          {subtitle}
        </p>
      </div>
      <div className="flex items-center">
        <UpdateButton />
        <TopBarActions />
      </div>
    </div>
  </AppHeaderStrip>
);

export const usePageSubtitle = (subtitle?: string) => {
  useEffect(() => {
    setPageSubtitle(subtitle);

    return () => setPageSubtitle(undefined);
  }, [subtitle]);
};

export const PageTopBar = () => {
  const { pathname } = useLocation();
  const subtitle = usePageSubtitleValue();

  return <TopBar subtitle={subtitle} title={getNavItemLabel(pathname)} />;
};
