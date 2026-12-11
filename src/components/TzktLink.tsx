import { type IconProps } from "../assets/icons/types";

import { WindowLinkIcon } from "../assets/icons/WindowLink";
import { safeExternalHref } from "../utils/safe-external-href";

export const TzktLink = ({ url, ...props }: { url: string } & IconProps) => (
  <a data-testid="tzkt-link" href={safeExternalHref(url)} rel="noopener noreferrer" target="_blank">
    <WindowLinkIcon {...props} />
  </a>
);
