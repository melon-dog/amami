import { type ReactNode } from "react";

type Props = {
  icon: ReactNode;
  size?: string;
  onClick?: () => void;
};

export const CircleIcon = ({ icon, size = "48px", onClick = () => { } }: Props) => (
  <div
    className="
      m-auto flex items-center justify-center rounded-full bg-surface-raised
    "
    onClick={onClick}
    style={{ height: size, width: size }}
  >
    {icon}
  </div>
);
