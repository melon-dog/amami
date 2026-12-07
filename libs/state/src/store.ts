import { configureStore } from "@reduxjs/toolkit";
import { type Storage, persistReducer, persistStore } from "redux-persist";

import { makePersistConfigs, makePersistedReducer, makeReducer } from "./reducer";
import { accountsSlice } from "./slices/accounts/accounts";

// Create initial store without persistence
export const makeStore = () => {
  const rootReducer = makeReducer();

  return configureStore({
    reducer: rootReducer,
    middleware: getDefaultMiddleware =>
      getDefaultMiddleware({
        serializableCheck: {
          // Needed to remove warning
          // https://github.com/rt2zz/redux-persist/issues/988#issuecomment-552242978
          ignoredActions: [
            "persist/FLUSH",
            "persist/REHYDRATE",
            "persist/PAUSE",
            "persist/PERSIST",
            "persist/PURGE",
            "persist/REGISTER",
          ],
        },
      }),
  });
};

// Create a store that rehydrates persisted wallet data on startup
export const makePersistedStore = (storage?: Storage) =>
  configureStore({
    reducer: makePersistedReducer(storage),
    middleware: getDefaultMiddleware =>
      getDefaultMiddleware({
        serializableCheck: {
          // Needed to remove warning
          // https://github.com/rt2zz/redux-persist/issues/988#issuecomment-552242978
          ignoredActions: [
            "persist/FLUSH",
            "persist/REHYDRATE",
            "persist/PAUSE",
            "persist/PERSIST",
            "persist/PURGE",
            "persist/REGISTER",
          ],
        },
      }),
  });

// Initialize persistence after authentication
export const initializePersistence = (
  store: ReturnType<typeof makeStore>,
  password: string,
  storage?: Storage
) => {
  if (!password) {
    throw new Error("Password is required to initialize persistence");
  }

  const { rootPersistConfig, accountsPersistConfig } = makePersistConfigs(storage, password);
  const rootReducer = makeReducer();

  // Create persisted reducers
  const persistedRootReducer = persistReducer(rootPersistConfig, rootReducer);
  const persistedAccountsReducer = persistReducer(accountsPersistConfig, accountsSlice.reducer);

  // Combine persisted reducers
  const finalReducer = (state: any, action: any) => {
    const rootState = persistedRootReducer(state, action);

    if (state?.accounts) {
      const accountsState = persistedAccountsReducer(state.accounts, action);
      return { ...rootState, accounts: accountsState };
    }

    return rootState;
  };

  // Update store's reducer
  store.replaceReducer(finalReducer);

  const persistor = persistStore(store);

  return { persistor };
};

export type AmamiStore = ReturnType<typeof makeStore>;
export type RootState = ReturnType<AmamiStore["getState"]>;
export type AppDispatch = AmamiStore["dispatch"];
