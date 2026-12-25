import { type ReactNode } from "react";

type Props = {
  icon: ReactNode;
  size?: string;
};

export const CircleIcon = ({ icon, size = "48px" }: Props) => (
  <div
    aria-hidden="true"
    className="
      m-auto flex items-center justify-center rounded-full bg-surface-raised
    "
    style={{ height: size, width: size }}
  >
    {icon}
  </div>
);
