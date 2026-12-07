import { Tabs, type TabsTriggerProps } from "@amami/components";
import { type PropsWithChildren } from "react";

export const SmallTab = ({ children, ...props }: PropsWithChildren<TabsTriggerProps>) => (
  <Tabs.Trigger {...props} className="px-3 text-sm">
    {children}
  </Tabs.Trigger>
);
