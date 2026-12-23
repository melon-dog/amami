import { Button, Popover } from "@amami/components";

import { FileCopyIcon } from "../../assets/icons";
import { useCopyToClipboard } from "../../hooks/useCopyToClipboard";
import { CopiedNotice } from "../CopiedNotice";

/** Compact copy action for JSON surfaces, with the shared copied notice. */
export const JsonCopyButton = ({
  value,
  label = "Copy JSON",
  testId,
}: {
  value: string;
  label?: string;
  testId?: string;
}) => {
  const { copied, copy, reset } = useCopyToClipboard();

  return (
    <Popover.Root
      onOpenChange={({ open }) => {
        if (!open) {
          reset();
        }
      }}
      open={copied}
      positioning={{ placement: "top-end" }}
    >
      <Popover.Trigger asChild>
        <Button
          aria-label={label}
          className="
            bg-gray-900/80 text-gray-400 backdrop-blur-xs
            hover:text-green
          "
          data-testid={testId}
          onClick={() => void copy(value)}
          size="xs"
          variant="ghost"
        >
          <FileCopyIcon className="block-4 inline-4 stroke-current" />
        </Button>
      </Popover.Trigger>
      <Popover.Positioner>
        <CopiedNotice />
      </Popover.Positioner>
    </Popover.Root>
  );
};
