import { JsonFrame, JsonViewer, Switch } from "@amami/components";

import { useState } from "react";

import { WarningIcon } from "../../assets/icons";

const parseJsonPayload = (payload: string): object | null => {
  try {
    const parsed: unknown = JSON.parse(payload);

    return typeof parsed === "object" && parsed !== null ? parsed : null;
  } catch {
    return null;
  }
};

export const BeaconPayloadPreview = ({
  payload,
  parsedPayload,
  parsingError,
  validationError,
  validationWarning,
}: {
  payload: string;
  parsedPayload: string;
  parsingError: boolean;
  validationError?: string;
  validationWarning?: string;
}) => {
  const [showRaw, setShowRaw] = useState(false);
  const jsonPayload = showRaw ? null : parseJsonPayload(parsedPayload);

  return (
    <section aria-label="Payload to sign">
      <div className="mbe-3 flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold">Review the message</h3>
          <p className="mbs-1 text-sm text-text-muted">
            Check the content before approving this signature.
          </p>
        </div>
        {!parsingError && (
          <div className="flex items-center gap-2">
            <span className="text-sm text-text-muted">Raw</span>
            <Switch.Root
              aria-label="Show raw payload"
              checked={showRaw}
              onCheckedChange={({ checked }) => setShowRaw(checked)}
            >
              <Switch.HiddenInput />
              <Switch.Control>
                <Switch.Thumb />
              </Switch.Control>
            </Switch.Root>
          </div>
        )}
      </div>
      <JsonFrame
        className="rounded-lg border border-border bg-surface-raised p-4"
        maxHeight="md"
      >
        {jsonPayload ? (
          <JsonViewer className="text-sm text-text" value={jsonPayload} />
        ) : (
          <p className="
            font-mono text-sm break-all whitespace-pre-wrap text-text
          ">
            {showRaw ? payload : parsedPayload.trim()}
          </p>
        )}
      </JsonFrame>
      {parsingError && (
        <div className="
          mbs-3 flex items-start gap-2 rounded-lg border border-danger
          bg-danger/10 p-3 text-sm text-danger-light
        ">
          <WarningIcon aria-hidden="true" className="
            mbs-0.5 shrink-0 block-4 inline-4
          " />
          <p>
            {validationError
              ? `${validationError} Signing is disabled for your safety.`
              : "We couldn’t decode this message. Signing is disabled for your safety."}
          </p>
        </div>
      )}
      {validationWarning && (
        <div
          className="
            mbs-3 flex items-start gap-2 rounded-lg border border-border-strong
            bg-surface-raised p-3 text-sm text-text
          "
          data-testid="beacon-payload-warning"
        >
          <WarningIcon aria-hidden="true" className="
            mbs-0.5 shrink-0 block-4 inline-4
          " />
          <p>{validationWarning}</p>
        </div>
      )}
    </section>
  );
};
