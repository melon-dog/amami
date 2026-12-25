import { CheckIcon } from "../assets/icons/CheckIcon";

/** Compact confirmation shown after copying a value to the clipboard. */
export const CopiedNotice = () => (
  <div className="
    flex items-center gap-1.5 rounded-md border border-border-strong
    bg-surface-raised px-2.5 py-1.5 shadow-lg select-none
  ">
    <CheckIcon className="block-3 inline-3" stroke="var(--color-success)" />
    <p className="text-xs text-text">Copied</p>
  </div>
);
