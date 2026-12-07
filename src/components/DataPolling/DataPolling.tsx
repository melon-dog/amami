import { useDataPolling } from "@amami/data-polling";

/**
 * Keeps the polling subscriptions away from the application shell so a poll
 * can only re-render this leaf instead of the whole route tree.
 */
export const DataPolling = () => {
  useDataPolling();

  return null;
};
