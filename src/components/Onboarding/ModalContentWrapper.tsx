import { type ReactElement } from "react";

import { CircleIcon } from "../CircleIcon";

type Props = {
  title: string;
  subtitle?: string;
  icon: ReactElement;
  children: ReactElement;
};

export const ModalContentWrapper = ({ children, icon, title, subtitle }: Props) => (
  <div className="flex flex-col items-center gap-0 max-block-[83vh]">
    <div className="mbe-4">
      <CircleIcon icon={icon} size="48px" />
    </div>
    <div className="mbe-8 flex flex-col items-center justify-center inline-85">
      <h2 className="text-xl/6.5 font-semibold">{title}</h2>
      {subtitle && (
        <p className="mbs-2.5 text-center text-sm/4.5 text-gray-400">{subtitle}</p>
      )}
    </div>
    {children}
  </div>
);
