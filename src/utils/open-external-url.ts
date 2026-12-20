import { safeExternalHref } from "./safe-external-href";

/**
 * Opens an external URL in a new tab, ignoring hrefs that target a scheme that
 * is not safe (see `safeExternalHref`).
 */
export const openExternalUrl = (href?: string | null) => {
  const url = safeExternalHref(href);

  if (!url) {
    return;
  }

  window.open(url, "_blank", "noopener,noreferrer");
};
