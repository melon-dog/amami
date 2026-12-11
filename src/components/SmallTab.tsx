import { Tabs, type TabsTriggerProps } from "@amami/components";
import { type PropsWithChildren } from "react";

export const SmallTab = ({ children, ...props }: PropsWithChildren<TabsTriggerProps>) => (
  <Tabs.Trigger {...props} className="
    inline-flex items-center px-3 text-sm font-semibold
  ">
    {children}
  </Tabs.Trigger>
);
