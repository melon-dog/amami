import { Button, Popover } from "@amami/components";

import { FileCopyIcon } from "../../assets/icons";
import { useCopyToClipboard } from "../../hooks/useCopyToClipboard";
import { CopiedNotice } from "../CopiedNotice";

const COPIED_POPUP_DURATION = 2000;

export const SecretCopyButton = ({ value }: { value: string }) => {
  const { copied, copy } = useCopyToClipboard({
    feedbackDuration: COPIED_POPUP_DURATION,
    sensitive: true,
  });

  return (
    <Popover.Root
      autoFocus={false}
      closeOnInteractOutside={false}
      open={copied}
      positioning={{ placement: "bottom" }}
    >
      <Popover.Trigger asChild>
        <Button className="inline-full" onClick={() => void copy(value)} variant="outline">
          <FileCopyIcon className="stroke-text-subtle" />
          Copy to clipboard
        </Button>
      </Popover.Trigger>
      <Popover.Positioner>
        <CopiedNotice />
      </Popover.Positioner>
    </Popover.Root>
  );
};
