import { type PropsWithChildren } from "react";

import { AnimationsCard } from "./AnimationsCard";
import { SectionsCategory } from "./SectionsCategory";

export const PreferencesDrawerBody = () => (
  <div className="flex flex-col block-full">
    <h2 className="mbe-6 text-xl font-semibold">Preferences</h2>
    <PreferencesCategory title="Appearance">
      <AnimationsCard />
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
    <h3 className="mbe-3 text-sm font-semibold text-gray-400">{title}</h3>
    {description && <p className="mbe-3 text-sm text-gray-400">{description}</p>}
    {children}
  </div>
);
