import { useSelectedNetwork } from "@amami/state";
import { type IconProps } from "../assets/icons/types";

import { MAKI_BRAND_COLOR, MakiIcon } from "../assets/icons";

export const MakiLogo = (props: IconProps) => {
  const network = useSelectedNetwork();

  return (
    <MakiIcon
      data-testid="maki-logo"
      fishColor={network.name === "mainnet" ? MAKI_BRAND_COLOR : "black"}
      {...props}
    />
  );
};
