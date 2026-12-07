/* istanbul ignore file */
import { DynamicModalProvider, useDynamicModalActions } from "@amami/components";
import {
  WalletClient,
  useCurrentAccount,
  useGetUserAlerts,
  useImplicitAccounts,
  useResetBeaconConnections,
} from "@amami/state";
import { noop } from "@amami/utils";
import { useEffect, useEffectEvent } from "react";
import { HashRouter, Navigate, Route, Routes } from "react-router";

import { DataPolling } from "./components/DataPolling/DataPolling";
import { SocialLoginWarningModal } from "./components/SocialLoginWarningModal/SocialLoginWarningModal";
import { WindowDragRegion } from "./components/WindowDragRegion";
import { ObjktLogosProvider } from "./providers/ObjktLogosProvider";
import { BeaconProvider } from "./utils/beacon/BeaconProvider";
import { persistor } from "./utils/persistor";
import { useDeeplinkHandler } from "./utils/useDeeplinkHandler";
import { AddressBookView } from "./views/addressBook/AddressBookView";
import { AppLayout } from "./views/AppLayout";
import { BatchPage } from "./views/batch/BatchPage";
import { HelpView } from "./views/help/HelpView";
import { HomeView } from "./views/home/HomeView";
import { NFTsView } from "./views/nfts/NftsView";
import { OperationsView } from "./views/operations/OperationsView";
import { SettingsView } from "./views/settings/SettingsView";
import { TokensPage } from "./views/tokens/TokensPage";
import { WelcomeScreen } from "./WelcomeScreen";

// Hash router is required for electron prod build:
// https://stackoverflow.com/a/75648956/6797267

const APP_ROUTES = (
  <Route element={<AppLayout />}>
    <Route element={<HomeView />} path="/home" />
    <Route element={<HomeView />} path="/home/:ownerPkh/:nftId" />
    <Route element={<NFTsView />} path="/nfts" />
    <Route element={<OperationsView />} path="/operations" />
    <Route element={<TokensPage />} path="/tokens" />
    <Route element={<AddressBookView />} path="/address-book" />
    <Route element={<SettingsView />} path="/settings" />
    <Route element={<HelpView />} path="/help" />
    <Route element={<BatchPage />} path="/batch" />
  </Route>
);

export const Router = () => {
  useDeeplinkHandler();
  const isLoggedIn = useImplicitAccounts().length > 0;

  return (
    <>
      <WindowDragRegion />
      {isLoggedIn ? <LoggedInRouter /> : <LoggedOutRouter />}
    </>
  );
};

const LoggedInRouter = () => (
  <>
    <DataPolling />
    <HashRouter>
      <ObjktLogosProvider>
        <DynamicModalProvider>
          <LoggedInContent />
        </DynamicModalProvider>
      </ObjktLogosProvider>
    </HashRouter>
  </>
);

const LoggedInContent = () => {
  const { openWith } = useDynamicModalActions();
  const currentUser = useCurrentAccount();
  const getUserAlerts = useGetUserAlerts();

  const showSocialLoginWarning = useEffectEvent(() => {
    if (currentUser?.type === "social") {
      const isInformed = getUserAlerts("isSocialLoginWarningShown");

      if (!isInformed) {
        void openWith(<SocialLoginWarningModal />, { closeOnEsc: false });
      }
    }
  });

  useEffect(() => {
    showSocialLoginWarning();
  }, [currentUser]);

  return (
    <BeaconProvider>
      <Routes>
        {APP_ROUTES}
        <Route element={<Navigate to="/home" />} path="/*" />
      </Routes>
    </BeaconProvider>
  );
};

const LoggedOutRouter = () => {
  const resetBeaconConnections = useResetBeaconConnections();

  useEffect(() => {
    WalletClient.destroy().then(resetBeaconConnections).catch(noop);
  }, [resetBeaconConnections]);

  useEffect(() => {
    if (localStorage.getItem("migration_to_2_3_5_completed")) {
      return;
    }

    const getBackupData = async () => {
      const backupData = await window.electronAPI.getBackupData();

      if (!backupData) {
        localStorage.setItem("migration_to_2_3_5_completed", "true");
        return;
      }

      persistor.pause();

      await persistor.flush();
      localStorage.clear();

      localStorage.setItem("migration_to_2_3_5_completed", "true");
      localStorage.setItem("persist:accounts", JSON.stringify(backupData["persist:accounts"]));
      localStorage.setItem("persist:root", JSON.stringify(backupData["persist:root"]));

      persistor.persist();

      window.location.reload();
    };

    getBackupData().catch(() => { });
  }, []);

  return (
    <HashRouter>
      <Routes>
        <Route element={<Navigate to="/welcome" />} path="/*" />
        <Route element={<WelcomeScreen />} path="/welcome" />
      </Routes>
    </HashRouter>
  );
};
