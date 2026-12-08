import { Separator } from "@amami/components";

import { type PropsWithChildren } from "react";

export const AppHeaderStrip = ({
  children,
  topOffset,
}: PropsWithChildren<{ topOffset: number }>) => (
  <div
    className="flex shrink-0 flex-col"
    style={{ blockSize: "calc(var(--app-header-height) + 1px)" }}
  >
    <div className="flex-1" style={{ paddingBlockStart: topOffset }}>
      {children}
    </div>
    <Separator />
  </div>
);
