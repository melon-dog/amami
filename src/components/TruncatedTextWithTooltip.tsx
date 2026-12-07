import { truncate } from "@amami/tezos";

import { Tooltip } from "./ui/tooltip";

export const TruncatedTextWithTooltip = ({
  text,
  maxLength,
}: {
  text: string;
  maxLength: number;
}) => {
  if (text.length <= maxLength) {
    return <p data-testid="truncated-text">{text}</p>;
  }
  return (
    <Tooltip content={text}>
      <p data-testid="truncated-text">{truncate(text, maxLength)}</p>
    </Tooltip>
  );
};
