import { type ComponentProps } from "react";
import { Image } from "@amami/components";
import { type RawPkh } from "@amami/tezos";

export const TokenIcon = ({
  contract,
  ...props
}: { contract: RawPkh } & ComponentProps<typeof Image> & Record<string, unknown>) => {
  const url = `https://services.tzkt.io/v1/avatars/${contract}`;
  return <Image src={url} {...props} />;
};
