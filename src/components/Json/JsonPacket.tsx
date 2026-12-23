import { JsonFrame, JsonViewer } from "@amami/components";

import { JsonCopyButton } from "./JsonCopyButton";

/** Read-only JSON packet with syntax highlighting and a compact copy action. */
export const JsonPacket = ({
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
}) => (
  <div className="rounded-lg border border-gray-800 bg-gray-900/40 p-3" data-testid={testId}>
    <div className="mbe-2 flex items-center justify-between gap-2">
      <p className="text-sm font-semibold text-gray-200">{title}</p>
      <span className="font-mono text-xs text-gray-450">JSON</span>
    </div>
    <div className="relative">
      <JsonFrame className="min-block-36" maxHeight="sm">
        <JsonViewer data-testid={`${testId}-value`} json={value} />
      </JsonFrame>
      <div className="absolute inset-e-2 inset-bs-2">
        <JsonCopyButton
          label={copyLabel}
          testId={copyTestId ?? `${testId}-copy`}
          value={value}
        />
      </div>
    </div>
  </div>
);
