import { type ReactNode } from "react";

export const NestedScroll = (props: { children: ReactNode }) => (
  <div className="overflow-y-auto pe-6 block-full">{props.children}</div>
);
