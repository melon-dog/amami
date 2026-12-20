import { type Middleware } from "@reduxjs/toolkit";

import { settingsActions } from "./slices/settings";

/**
 * Actions which persist important secret material. Each one resets the backup
 * reminder so the user is asked to download a fresh local backup.
 */
export const SECRET_SAVING_ACTIONS = new Set([
  "accounts/addMnemonicAccounts",
  "accounts/addSecretKey",
  "accounts/addKeyringSecretKey",
  "accounts/promotePendingKeyringSecret",
  "accounts/saveTzaDraft",
  "accounts/changeMnemonicPassword/fulfilled",
]);

export const secretActivityMiddleware: Middleware = store => next => action => {
  const result = next(action);
  const type = (action as { type?: string }).type;
  if (type && SECRET_SAVING_ACTIONS.has(type)) {
    store.dispatch(settingsActions.recordSecretSaved(Date.now()));
  }
  return result;
};
