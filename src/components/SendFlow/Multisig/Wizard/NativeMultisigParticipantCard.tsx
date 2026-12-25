import { type NativeMultisigParticipant } from "@amami/core";
import { formatPkh } from "@amami/tezos";
import { Button } from "@amami/components";

import { HashText } from "../../../HashText";

export const NativeMultisigParticipantCard = ({
  participant,
  onRemove,
}: {
  participant: NativeMultisigParticipant;
  onRemove?: () => void;
}) => (
  <div
    className="
      mbe-2 flex items-center justify-between gap-3 rounded-md border
      border-border bg-surface-raised/40 p-3
    "
    data-testid={`native-participant-card-${participant.pkh}`}
  >
    <div className="min-inline-0">
      <p className="truncate text-sm font-semibold text-text">
        {participant.label?.trim() || formatPkh(participant.pkh, 8)}
      </p>
      <p className="font-mono text-xs text-text-subtle">
        <HashText hash={participant.pkh} />
      </p>
    </div>
    <div className="flex shrink-0 items-center gap-2">
      <span
        className="
          rounded-md bg-success/10 px-2 py-0.5 text-xs text-success-light
        "
        data-testid={`native-participant-verified-${participant.pkh}`}
      >
        Verified data
      </span>
      {onRemove && (
        <Button
          data-testid={`remove-native-participant-${participant.pkh}`}
          onClick={onRemove}
          size="sm"
          type="button"
          variant="tertiary"
        >
          Remove
        </Button>
      )}
    </div>
  </div>
);
