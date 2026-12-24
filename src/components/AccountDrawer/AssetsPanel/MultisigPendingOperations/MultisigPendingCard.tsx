import { Capsule } from "@amami/components";

import { type ReactNode } from "react";

import { HashText } from "../../../HashText";

export const MultisigPendingCard = ({
  id,
  statusLabel = "Approved",
  countLabel,
  countTestId = "approved-approvals-count",
  summary,
  children,
  testId = `multisig-pending-operation-${id}`,
}: {
  id: string;
  statusLabel?: string;
  countLabel: string;
  countTestId?: string;
  summary: ReactNode;
  children: ReactNode;
  testId?: string;
}) => (
  <section
    className="
      border-be border-border pbe-5
      last:border-transparent
    "
    data-testid={testId}
  >
    <div className="mbe-2 flex items-center justify-between gap-3">
      <h2 className="font-mono text-xs tracking-wide text-text-muted uppercase">
        Pending #<HashText hash={id} />
      </h2>
      <div className="flex items-center gap-1.5">
        <span className="text-xs text-text-subtle">{statusLabel}</span>
        <Capsule
          className="rounded-md bg-surface-raised px-2 py-0.5 text-text"
          data-testid={countTestId}
        >
          {countLabel}
        </Capsule>
      </div>
    </div>
    {summary}
    <div className="mbs-2 flex flex-col">{children}</div>
  </section>
);
