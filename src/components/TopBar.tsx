import {
  Button,
  IconButton,
  useDynamicModalActions,
  useMediaQuery,
} from "@amami/components";
import { assetsActions, useAppDispatch, useIsLoading, useLastTimeUpdated } from "@amami/state";

import { differenceInMinutes, formatDistance } from "@amami/utils";
import {
  type PropsWithChildren,
  createContext,
  memo,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { useLocation } from "react-router";

import { AppHeaderStrip } from "./AppHeaderStrip";
import { useOpenBuyTez } from "./BuyTez/useOpenBuyTez";
import { FetchingIcon } from "../assets/icons";
import { FormPage as SendTezForm } from "./SendFlow/Tez/FormPage";
import { CheckIcon } from "../assets/icons/CheckIcon";

const UpdateButton = memo(function UpdateButton() {
  const lastTimeUpdated = useLastTimeUpdated();
  const [isSmallSize] = useMediaQuery(["(max-width: 1200px)"]);

  if (isSmallSize || lastTimeUpdated === null) {
    return null;
  }

  return <UpdateButtonContent lastTimeUpdated={lastTimeUpdated} />;
});

const ManualRefetchWatcher = ({ onDone }: { onDone: () => void }) => {
  const isLoading = useIsLoading();
  const hasStarted = useRef(false);

  useEffect(() => {
    if (isLoading) {
      hasStarted.current = true;
    } else if (hasStarted.current) {
      onDone();
    }
  }, [isLoading, onDone]);

  return null;
};

const UpdateButtonContent = ({ lastTimeUpdated }: { lastTimeUpdated: string }) => {
  const dispatch = useAppDispatch();
  const [showUpdatedJustNow, setShowUpdatedJustNow] = useState(false);
  const [isManualRefetching, setIsManualRefetching] = useState(false);
  const [changeOpacity, setChangeOpacity] = useState(false);

  const onManualRefetchDone = useCallback(() => {
    setIsManualRefetching(false);
    setShowUpdatedJustNow(true);
  }, []);

  useEffect(() => {
    if (!showUpdatedJustNow) {
      return;
    }

    const startFadeIn = setTimeout(() => setChangeOpacity(true), 0);
    const checkIcon = setTimeout(() => setChangeOpacity(false), 2000);
    const updateJustNow = setTimeout(() => setShowUpdatedJustNow(false), 3500);

    return () => {
      clearTimeout(startFadeIn);
      clearTimeout(checkIcon);
      clearTimeout(updateJustNow);
    };
  }, [showUpdatedJustNow]);

  const onClick = () => {
    setIsManualRefetching(true);
    dispatch(assetsActions.refetch());
  };

  const showLastTimeUpdated = differenceInMinutes(new Date(), new Date(lastTimeUpdated)) >= 2;
  const transition = {
    opacity: changeOpacity ? 1 : 0,
    transition: "opacity 2s ease-in-out",
  };

  return (
    <>
      {isManualRefetching && <ManualRefetchWatcher onDone={onManualRefetchDone} />}
      <p
        className="inline text-sm text-gray-400"
        style={showUpdatedJustNow ? transition : undefined}
      >
        {showUpdatedJustNow && "Updated just now"}
        {showLastTimeUpdated &&
          `Updated ${formatDistance(new Date(lastTimeUpdated), new Date())} ago`}
      </p>
      <IconButton
        className="
          ms-2 me-9
          active:bg-green active:text-white
        "
        aria-label="refetch"
        data-testid="refetch-button"
        loading={isManualRefetching}
        onClick={onClick}
        style={{
          backgroundColor: showUpdatedJustNow ? "var(--color-green)" : "var(--color-gray-500)",
        }}
        variant="circle_without_hover_color"
      >
        {showUpdatedJustNow ? (
          <CheckIcon style={transition} />
        ) : (
          <FetchingIcon className="text-white" />
        )}
      </IconButton>
    </>
  );
};

const TopBarActions = memo(function TopBarActions() {
  const { openWith } = useDynamicModalActions();
  const openBuyTez = useOpenBuyTez();

  return (
    <>
      <Button onClick={openBuyTez} variant="tertiary">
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
          <p className="text-xs text-gray-450" data-testid="nft-total-amount">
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

const PAGE_TITLES = [
  { path: "/home", title: "Accounts" },
  { path: "/nfts", title: "NFTs" },
  { path: "/operations", title: "Operations" },
  { path: "/tokens", title: "Tokens" },
  { path: "/address-book", title: "Address Book" },
  { path: "/settings", title: "Settings" },
  { path: "/help", title: "Help" },
  { path: "/batch", title: "Batch" },
];

const getPageTitle = (pathname: string) =>
  PAGE_TITLES.find(({ path }) => pathname === path || pathname.startsWith(`${path}/`))?.title ??
  "Accounts";

const PageSubtitleValueContext = createContext<string | undefined>(undefined);
const PageSubtitleSetterContext = createContext<(subtitle?: string) => void>(() => { });

export const PageSubtitleProvider = ({ children }: PropsWithChildren) => {
  const [subtitle, setSubtitle] = useState<string | undefined>(undefined);

  return (
    <PageSubtitleSetterContext.Provider value={setSubtitle}>
      <PageSubtitleValueContext.Provider value={subtitle}>
        {children}
      </PageSubtitleValueContext.Provider>
    </PageSubtitleSetterContext.Provider>
  );
};

export const usePageSubtitle = (subtitle?: string) => {
  const setSubtitle = useContext(PageSubtitleSetterContext);

  useEffect(() => {
    setSubtitle(subtitle);

    return () => setSubtitle(undefined);
  }, [setSubtitle, subtitle]);
};

export const PageTopBar = () => {
  const { pathname } = useLocation();
  const subtitle = useContext(PageSubtitleValueContext);

  return <TopBar subtitle={subtitle} title={getPageTitle(pathname)} />;
};
