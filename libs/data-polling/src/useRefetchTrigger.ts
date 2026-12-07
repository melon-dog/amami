import { useAppSelector } from "@amami/state";

export const useRefetchTrigger = () => useAppSelector(state => state.assets.refetchTrigger);
