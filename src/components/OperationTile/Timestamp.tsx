import { differenceInDays, format, formatDistance } from "@amami/utils";

import { cn } from "@amami/components";
import { useContext } from "react";

import { OperationTileContext } from "./OperationTileContext";

export const Timestamp = ({ timestamp }: { timestamp: string | undefined }) => {
  const tileContext = useContext(OperationTileContext);

  if (!timestamp) {
    return null;
  }

  return (
    <p
      className={cn("text-sm text-text-muted", tileContext.mode === "drawer" && `
        text-xs
      `)}
      data-testid="timestamp"
    >
      {getDisplayTimestamp(timestamp)}
    </p>
  );
};

// Display the time difference in minutes if it’s less than an hour,
// in hours if it’s less than a day,
// and in days if it’s less than two days.
// Otherwise, it will display the date in the dd MMM yyyy format
export const getDisplayTimestamp = (timestamp: string): string => {
  const currentDate = new Date();
  const timestampDate = new Date(timestamp);

  const dayDifference = differenceInDays(currentDate, timestampDate);

  if (dayDifference < 2) {
    return formatDistance(timestampDate, currentDate, { addSuffix: true });
  } else {
    return format(timestampDate, "dd MMM yyyy");
  }
};
