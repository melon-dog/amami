import { Button, Popover, cn } from "@amami/components";
import { formatPkh, truncateMiddle } from "@amami/tezos";

import { type ComponentProps } from "react";

import { FileCopyIcon } from "../assets/icons";
import { useCopyToClipboard } from "../hooks/useCopyToClipboard";
import { CopiedNotice } from "./CopiedNotice";
import { HASH_DISPLAY_LENGTH } from "./HashText";

export const CopyableAddress = ({
  pkh,
  formatAddress = true,
  copyable = true,
  copyIconSize = 16,
  truncateLength = HASH_DISPLAY_LENGTH,
  textClassName,
  ...rest
}: {
  pkh: string;
  formatAddress?: boolean;
  copyable?: boolean;
  copyIconSize?: number;
  truncateLength?: number;
  textClassName?: string;
} & ComponentProps<"div">) => {
  const displayText = formatAddress ? formatPkh(pkh) : pkh;

  return (
    <CopyableText
      copyIconSize={copyIconSize}
      copyValue={copyable ? pkh : undefined}
      textClassName={textClassName}
      displayText={truncateMiddle(displayText, truncateLength)}
      title={pkh}
      {...rest}
    />
  );
};

export const CopyableText = ({
  displayText,
  copyValue,
  copyAriaLabel = "Copy address",
  copyIconSize,
  textClassName,
  className,
  ...rest
}: {
  displayText: string;
  copyValue?: string;
  copyAriaLabel?: string;
  copyIconSize?: number;
  textClassName?: string;
} & ComponentProps<"div">) => {
  const { copied, copy, reset } = useCopyToClipboard({ feedbackDuration: 1000 });

  const onClickCopyIcon = async () => {
    if (!copyValue) {
      return;
    }

    await copy(copyValue);
  };

  return (
    <div {...rest} className={cn("flex items-center min-inline-0", className)}>
      <p className={cn("me-1.5 text-sm text-text-muted", textClassName)}>{displayText}</p>
      {copyValue && (
        <Popover.Root
          onOpenChange={({ open }) => {
            if (!open) {
              reset();
            }
          }}
          open={copied}
          positioning={{ placement: "bottom" }}
        >
          <Button
            aria-expanded={copied}
            aria-label={copyAriaLabel}
            className="
              ms-1 grid shrink-0 place-items-center rounded-sm text-text
              transition-colors block-4
              hover:text-primary
            "
            onClick={onClickCopyIcon}
            unstyled
          >
            <FileCopyIcon
              className="block-full inline-full"
              height={copyIconSize}
              stroke="currentColor"
              width={copyIconSize}
            />
          </Button>
          <Popover.Positioner>
            <CopiedNotice />
          </Popover.Positioner>
        </Popover.Root>
      )}
    </div>
  );
};
