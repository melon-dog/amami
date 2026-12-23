import { useEffect, useRef, useState } from "react";

const COPIED_FEEDBACK_DURATION = 2000;

const writeToNavigator = (value: string) => navigator.clipboard.writeText(value);

type CopyToClipboardOptions = {
  feedbackDuration?: number;
  writeText?: (value: string) => Promise<void> | void;
};

/**
 * Copies text and exposes short-lived feedback. The writer is injectable so
 * the desktop app can route copies through Electron's clipboard.
 */
export const useCopyToClipboard = ({
  feedbackDuration = COPIED_FEEDBACK_DURATION,
  writeText = writeToNavigator,
}: CopyToClipboardOptions = {}) => {
  const [copied, setCopied] = useState(false);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(
    () => () => {
      if (timeoutRef.current !== undefined) {
        clearTimeout(timeoutRef.current);
      }
    },
    []
  );

  const reset = () => {
    setCopied(false);

    if (timeoutRef.current !== undefined) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = undefined;
    }
  };

  /** Resolves to the write error, or undefined when the copy succeeded. */
  const copy = async (value: string): Promise<unknown> => {
    try {
      await writeText(value);
    } catch (error) {
      setCopied(false);
      return error;
    }

    setCopied(true);

    if (timeoutRef.current !== undefined) {
      clearTimeout(timeoutRef.current);
    }
    timeoutRef.current = setTimeout(() => {
      setCopied(false);
      timeoutRef.current = undefined;
    }, feedbackDuration);

    return undefined;
  };

  return { copied, copy, reset };
};
