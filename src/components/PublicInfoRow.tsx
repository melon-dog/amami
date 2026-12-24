import { truncateMiddle } from "@amami/tezos";

import { CopyableText } from "./CopyableText";
import { DetailRow } from "./DetailRow";

const PUBLIC_INFO_VALUE_LENGTH = 36;

export const PublicInfoRow = ({
  label,
  value,
  copyLabel,
  emptyText = "Not available",
  testId,
  className,
  truncateLength = PUBLIC_INFO_VALUE_LENGTH,
}: {
  label: string;
  value?: string;
  copyLabel?: string;
  emptyText?: string;
  testId?: string;
  className?: string;
  truncateLength?: number;
}) => {
  const displayValue = value
    ? truncateMiddle(value, truncateLength)
    : emptyText;

  return (
    <DetailRow
      className={className}
      data-testid={testId ?? label}
      label={label}
      value={
        value ? (
          copyLabel ? (
            <CopyableText
              copyAriaLabel={copyLabel}
              copyValue={value}
              displayText={displayValue}
              textClassName="font-mono break-all text-text!"
              title={value}
            />
          ) : (
            <span className="break-all" title={value}>
              {displayValue}
            </span>
          )
        ) : (
          <span className="text-text-subtle">{emptyText}</span>
        )
      }
    />
  );
};
