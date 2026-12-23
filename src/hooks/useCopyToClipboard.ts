import { useCopyToClipboard as useBaseCopyToClipboard } from "@amami/components";

import { getElectronAPI } from "../utils/electron-api";

/** How long a copied secret stays in the clipboard before it is cleared. */
const SECRET_CLIPBOARD_TIMEOUT = 30_000;

// This timer intentionally outlives the component: a secret must be cleared
// from the clipboard even if the view that copied it unmounts.
let clipboardClearTimeout: number | undefined;

const writeToClipboard = (value: string, sensitive: boolean) => {
  const api = getElectronAPI();

  if (api) {
    api.clipboardWriteText(value, sensitive);
    return;
  }

  return navigator.clipboard.writeText(value);
};

const scheduleClipboardClear = () => {
  if (clipboardClearTimeout !== undefined) {
    window.clearTimeout(clipboardClearTimeout);
  }

  clipboardClearTimeout = window.setTimeout(() => {
    getElectronAPI()?.clipboardClear();
    clipboardClearTimeout = undefined;
  }, SECRET_CLIPBOARD_TIMEOUT);
};

type CopyToClipboardOptions = NonNullable<
  Parameters<typeof useBaseCopyToClipboard>[0]
> & {
  /** Clears the clipboard 30 seconds after the latest copy. */
  sensitive?: boolean;
};

export const useCopyToClipboard = ({
  sensitive = false,
  ...options
}: CopyToClipboardOptions = {}) => {
  const base = useBaseCopyToClipboard({
    ...options,
    writeText: value => writeToClipboard(value, sensitive),
  });

  const copy = async (value: string) => {
    if (sensitive) {
      scheduleClipboardClear();
    }

    return base.copy(value);
  };

  return { ...base, copy };
};
