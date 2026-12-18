import { Switch } from "@amami/components";

import { useState } from "react";

import { WarningIcon } from "../../assets/icons";
import { JsonHighlight } from "../../components/AccountDrawer/JsonHighlight";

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
          <p className="mbs-1 text-sm text-gray-400">
            Check the content before approving this signature.
          </p>
        </div>
        {!parsingError && (
          <div className="flex items-center gap-2">
            <span className="text-sm text-gray-400">Raw</span>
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
      <div className="
        overflow-y-auto rounded-lg border border-gray-700 bg-gray-800 p-4
        max-block-72
      ">
        {jsonPayload ? (
          <pre className="text-sm whitespace-pre-wrap text-gray-300">
            <JsonHighlight json={JSON.stringify(jsonPayload, null, 2)} />
          </pre>
        ) : (
          <p className="
            font-mono text-sm break-all whitespace-pre-wrap text-gray-300
          ">
            {showRaw ? payload : parsedPayload.trim()}
          </p>
        )}
      </div>
      {parsingError && (
        <div className="
          mbs-3 flex items-start gap-2 rounded-lg border border-orange
          bg-orange/10 p-3 text-sm text-orange-light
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
            mbs-3 flex items-start gap-2 rounded-lg border border-gray-600
            bg-gray-800 p-3 text-sm text-gray-300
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
