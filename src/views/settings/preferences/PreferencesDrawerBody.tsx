import { type PropsWithChildren } from "react";

import { AnimationsCard } from "./AnimationsCard";
import { DollarAmountsCard } from "./DollarAmountsCard";
import { SectionsCategory } from "./SectionsCategory";

import { ThemeCard } from "./ThemeCard";

export const PreferencesDrawerBody = () => (
  <div className="flex flex-col block-full">
    <PreferencesCategory title="Appearance">
      <ThemeCard />
      <AnimationsCard />
      <DollarAmountsCard />
    </PreferencesCategory>
    <PreferencesCategory
      description="Choose which sections appear in the sidebar."
      title="Navigation"
    >
      <SectionsCategory />
    </PreferencesCategory>
  </div>
);

const PreferencesCategory = ({
  title,
  description,
  children,
}: PropsWithChildren<{ title: string; description?: string }>) => (
  <div className="mbe-6">
    <h3 className="
      mbe-2 text-xs font-semibold tracking-[0.08em] text-text-subtle uppercase
    ">
      {title}
    </h3>
    {description && <p className="mbe-3 text-sm text-text-muted select-none">{description}</p>}
    {children}
  </div>
);
