export const MultisigThreshold = ({
  threshold,
  signersAmount,
  label = "No. of approvals:",
  testId = "threshold",
}: {
  threshold: number;
  signersAmount: number;
  label?: string;
  testId?: string;
}) => (
  <div className="flex items-center gap-2" data-testid={testId}>
    <span className="font-mono text-xs font-medium text-text-muted">{label}</span>
    <span className="text-xs text-text-subtle">{`${threshold} out of ${signersAmount}`}</span>
  </div>
);
