import { type OperationProgressState } from "./useOperationProgress";

export const operationProgressMessages: Record<OperationProgressState, string> = {
  waiting: "Waiting for the operation to be included in a block…",
  included: "Included in a block. Waiting for confirmation…",
  confirmed: "Confirmed on the Tezos network.",
  failed: "The operation was not applied to the chain.",
  unavailable: "Unable to refresh the operation status. Retrying…",
};

const getProgressValue = (state: OperationProgressState) => {
  switch (state) {
    case "waiting":
    case "unavailable":
      return 0;
    case "included":
    case "failed":
      return 1;
    case "confirmed":
      return 2;
  }
};

const getProgressWidth = (state: OperationProgressState) => {
  switch (state) {
    case "waiting":
    case "unavailable":
      return "w-0 bg-primary";
    case "included":
      return "w-1/2 bg-primary";
    case "failed":
      return "w-1/2 bg-danger";
    case "confirmed":
      return "w-full bg-primary";
  }
};

const isComplete = (index: number, state: OperationProgressState) =>
  index === 0 || state === "confirmed" || (state === "included" && index === 1);

const isActive = (index: number, state: OperationProgressState) =>
  (index === 1 && (state === "waiting" || state === "unavailable" || state === "failed")) ||
  (index === 2 && state === "included");

export const OperationProgress = ({ state }: { state: OperationProgressState }) => (
  <div aria-live="polite" className="relative mbs-4">
    <div
      aria-label="Operation progress"
      aria-valuemax={2}
      aria-valuemin={0}
      aria-valuenow={getProgressValue(state)}
      aria-valuetext={operationProgressMessages[state]}
      className="
        absolute inset-x-2 inset-bs-1.75 overflow-hidden rounded-full
        bg-surface-raised block-0.5
      "
      role="progressbar"
    >
      <div
        className={`
          transition-[width] duration-500 ease-out block-full
          ${getProgressWidth(state)}
        `}
      />
      {(state === "waiting" || state === "included" || state === "unavailable") && (
        <div className={`
          absolute inset-y-0 origin-left rounded-full bg-primary inline-1/4
          motion-safe:animate-operation-progress
          ${state === "included" ? "inset-s-1/2" : "inset-s-0"}
        `} />
      )}
    </div>
    <ol className="relative flex">
      {["Submitted", "Included", "Confirmed"].map((label, index) => {
        const complete = isComplete(index, state);
        const active = isActive(index, state);
        const failed = index === 1 && state === "failed";
        const alignment =
          index === 0 ? "items-start text-start" : index === 2 ? "items-end text-end" : "items-center text-center";

        return (
          <li
            className={`
              flex flex-1 flex-col gap-1 text-xs
              ${alignment}
              ${complete ? "text-success" : failed ? "text-danger" : active ? `
                text-text
              ` : `text-text-subtle`}
            `}
            key={label}
          >
            <span
              aria-hidden="true"
              className={`
                relative z-10 rounded-full border-2 bg-surface block-4 inline-4
                ${complete ? "border-success bg-success" : failed ? "border-danger" : active ? `
                  border-primary
                ` : `border-border-strong`}
              `}
            />
            {label}
          </li>
        );
      })}
    </ol>
    <p className="mbs-3 text-center text-xs text-text-subtle">
      You can close this window at any time. Closing it won't cancel the operation.
    </p>
  </div>
);
