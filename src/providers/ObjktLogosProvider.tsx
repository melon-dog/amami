import { useAllContacts, useImplicitAccounts } from "@amami/state";
import { uniq } from "@amami/utils";
import { useQuery } from "@tanstack/react-query";
import { type PropsWithChildren, createContext, useContext, useEffect, useMemo } from "react";

import {
  fetchObjktLogos,
  readCachedLogos,
  resolveObjktLogoUrl,
  writeCachedLogo,
} from "../utils/objkt";

export type ObjktLogoMap = Record<string, string | null>;

export const ObjktLogosContext = createContext<ObjktLogoMap>({});

export const useObjktLogo = (pkh: string) => useContext(ObjktLogosContext)[pkh];

/**
 * Fetches the objkt profile logos of the software accounts and contacts in a
 * single batch and keeps them in a 30-day local cache. The automatic objkt
 * avatar is used for addresses without a profile logo.
 */
export const ObjktLogosProvider = ({ children }: PropsWithChildren) => {
  const accounts = useImplicitAccounts();
  const contacts = useAllContacts();

  const pkhs = useMemo(
    () =>
      uniq([
        ...accounts
          .filter(account => account.type === "mnemonic" || account.type === "secret_key")
          .map(account => account.address.pkh),
        ...Object.keys(contacts),
      ]).sort(),
    [accounts, contacts]
  );

  const cachedLogos = useMemo(() => readCachedLogos(pkhs), [pkhs]);
  const uncachedPkhs = useMemo(
    () => pkhs.filter(pkh => !Object.prototype.hasOwnProperty.call(cachedLogos, pkh)),
    [pkhs, cachedLogos]
  );

  const query = useQuery({
    queryKey: ["objkt-logos", uncachedPkhs],
    queryFn: () => fetchObjktLogos(uncachedPkhs),
    enabled: uncachedPkhs.length > 0,
    // Persistence is handled by the 30-day local cache; keep the active query
    // for the session without scheduling long-lived timers.
    staleTime: Infinity,
    gcTime: 24 * 60 * 60 * 1000,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    retry: false,
  });

  useEffect(() => {
    if (!query.data) {
      return;
    }

    for (const [pkh, logo] of Object.entries(query.data)) {
      if (logo) {
        writeCachedLogo(pkh, logo);
      }
    }
  }, [query.data]);

  const logos = useMemo(() => {
    const merged = { ...cachedLogos, ...(query.data ?? {}) };
    const resolved: ObjktLogoMap = {};

    for (const [pkh, logo] of Object.entries(merged)) {
      resolved[pkh] = logo ? resolveObjktLogoUrl(logo) : null;
    }

    return resolved;
  }, [cachedLogos, query.data]);

  return <ObjktLogosContext.Provider value={logos}>{children}</ObjktLogosContext.Provider>;
};
