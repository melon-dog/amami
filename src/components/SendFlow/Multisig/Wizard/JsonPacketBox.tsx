import { Button, Textarea } from "@amami/components";

import { useCopyToClipboard } from "../../../../hooks/useCopyToClipboard";

export const JsonPacketBox = ({
  title,
  value,
  copyLabel = "Copy JSON",
  testId,
  copyTestId,
}: {
  title: string;
  value: string;
  copyLabel?: string;
  testId: string;
  copyTestId?: string;
}) => {
  const { copied, copy } = useCopyToClipboard();

  return (
    <div
      className="rounded-lg border border-gray-800 bg-gray-900/40 p-3"
      data-testid={testId}
    >
      <div className="mbe-2 flex items-center justify-between gap-2">
        <p className="text-sm font-semibold text-gray-200">{title}</p>
        <span className="font-mono text-xs text-gray-450">JSON</span>
      </div>
      <Textarea
        aria-label={title}
        className="font-mono text-xs min-block-36"
        data-testid={`${testId}-value`}
        readOnly
        value={value}
      />
      <Button
        className="mbs-2 inline-full"
        data-testid={copyTestId ?? `${testId}-copy`}
        onClick={() => void copy(value)}
        size="lg"
        type="button"
      >
        {copied ? "Copied" : copyLabel}
      </Button>
    </div>
  );
};
