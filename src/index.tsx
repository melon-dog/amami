/* istanbul ignore file */
import "./fonts";
import "./zodConfig";
import "./index.css";

import { errorsActions } from "@amami/state";
import { getErrorContext } from "@amami/utils";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { Provider } from "react-redux";
import { PersistGate } from "redux-persist/integration/react";

import { ErrorBoundary } from "./components/ErrorBoundary";
import { ErrorPage } from "./components/ErrorPage";
import { Loader } from "./components/Loader/Loader";
import { IS_DEV } from "./env";
import { AppPreferences } from "./providers/AppPreferences";
import { ReactQueryProvider } from "./providers/ReactQueryProvider";
import { AmamiTheme } from "./providers/AmamiTheme";
import { Router } from "./Router";
import { persistor } from "./utils/persistor";
import { store } from "./utils/store";

const logError = (error: unknown, info: { componentStack?: string | null }) => {
  const normalizedError = error instanceof Error ? error : new Error(String(error));
  const errorContext = {
    ...getErrorContext(normalizedError),
    stacktrace: String(info.componentStack),
  };
  store.dispatch(errorsActions.add(errorContext));
};

// is used in e2e tests and local debugging to simplify state reading
if (IS_DEV) {
  Object.defineProperty(window, "reduxStore", { value: store });
}

const root = createRoot(document.getElementById("root") as HTMLElement);
root.render(
  <StrictMode>
    <AmamiTheme>
      <Provider store={store}>
        <PersistGate loading={<Loader />} persistor={persistor}>
          <AppPreferences>
            <ErrorBoundary fallback={<ErrorPage />} onError={logError}>
              <ReactQueryProvider>
                <Router />
              </ReactQueryProvider>
            </ErrorBoundary>
          </AppPreferences>
        </PersistGate>
      </Provider>
    </AmamiTheme>
  </StrictMode>
);
