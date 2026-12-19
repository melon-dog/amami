import { truncateMiddle } from "@amami/tezos";

import { type ComponentPropsWithoutRef } from "react";

export const HASH_DISPLAY_LENGTH = 33;

export const truncateHash = (hash: string) =>
  truncateMiddle(hash, HASH_DISPLAY_LENGTH);

export const HashText = ({
  hash,
  ...props
}: { hash: string } & Omit<ComponentPropsWithoutRef<"span">, "children">) => (
  <span title={hash} {...props}>
    {truncateHash(hash)}
  </span>
);
