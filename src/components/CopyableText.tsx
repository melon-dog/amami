import { type ComponentProps } from "react";
import { formatPkh } from "@amami/tezos";

import { FileCopyIcon } from "../assets/icons";
import { useToast } from "../hooks/useToast";

const TOAST_ID = "TOAST_ID";

export const CopyableAddress = ({
  pkh,
  formatAddress = true,
  copyable = true,
  copyIconSize,
  ...rest
}: {
  pkh: string;
  formatAddress?: boolean;
  copyable?: boolean;
  copyIconSize?: number;
  iconColor?: string;
} & ComponentProps<"div">) => (
  <CopyableText
    copyIconSize={copyIconSize}
    copyValue={copyable ? pkh : undefined}
    displayText={formatAddress ? formatPkh(pkh) : pkh}
    toastMessage="Address copied to clipboard"
    {...rest}
  />
);

const CopyableText = ({
  displayText,
  copyValue,
  copyIconSize,
  toastMessage,
  ...rest
}: {
  displayText: string;
  copyValue?: string;
  copyIconSize?: number;
  toastMessage?: string;
} & ComponentProps<"div">) => {
  const toast = useToast();
  const onClickCopyIcon = async () => {
    if (!copyValue) {
      return;
    }
    // Copy the value to clipboard.
    await navigator.clipboard.writeText(copyValue);
    // Prevent duplicate toasts.
    if (!toastMessage || toast.isActive(TOAST_ID)) {
      return;
    }
    toast({
      status: "success",
      description: toastMessage,
      id: TOAST_ID,
      isClosable: true,
    });
  };

  return (
    <div {...rest} className="flex items-center">
      <p className="me-1.5 text-sm text-gray-400">{displayText}</p>
      {copyValue && (
        <FileCopyIcon
          className="
            cursor-pointer stroke-gray-450
            hover:stroke-green
          "
          height={copyIconSize}
          onClick={() => onClickCopyIcon()}
          width={copyIconSize}
        />
      )}
    </div>
  );
};
