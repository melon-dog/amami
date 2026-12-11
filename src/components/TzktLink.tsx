import { type IconProps } from "../assets/icons/types";

import { WindowLinkIcon } from "../assets/icons/WindowLink";
import { safeExternalUrl } from "../utils/helpers";

export const TzktLink = ({ url, ...props }: { url: string } & IconProps) => (
  <a data-testid="tzkt-link" href={safeExternalUrl(url)} rel="noopener noreferrer" target="_blank">
    <WindowLinkIcon {...props} />
  </a>
);
