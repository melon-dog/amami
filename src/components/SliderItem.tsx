import { type ReactNode } from "react";

import { CircleIcon } from "./CircleIcon";

export type Item = {
  id: number;
  text: ReactNode;
  icon: ReactNode;
  image: string;
};

export const SlideItem = ({ item }: { item: Item }) => (
  <div
    data-testid={`slide-${item.id}`}
    className="bg-cover bg-center bg-no-repeat pbs-125 pbe-8.75 block-182.5"
    style={{ backgroundImage: `url(${item.image})` }}
  >
    <div className="flex flex-col items-center pbe-12.5">
      <CircleIcon icon={item.icon} size="58px" />
      <p className="mx-12.5 mbs-4 text-base inline-100">{item.text}</p>
    </div>
  </div>
);
