import { IconTile } from "@amami/components";
import { type ReactElement } from "react";

type Props = {
  title: string;
  subtitle?: string;
  icon: ReactElement;
  children: ReactElement;
};

export const ModalContentWrapper = ({ children, icon, title, subtitle }: Props) => (
  <div className="flex flex-col items-center gap-0 max-block-[83vh]">
    <div className="mbe-8 flex items-start gap-3 text-start inline-full">
      <IconTile className="bg-surface-raised">{icon}</IconTile>
      <div className="flex-1 min-inline-0">
        <h2 className="text-xl/tight font-semibold">{title}</h2>
        {subtitle && <p className="
          mbs-1.5 text-sm/normal text-text-muted select-none
        ">{subtitle}</p>}
      </div>
    </div>
    {children}
  </div>
);
