import { type IconProps } from "../assets/icons/types";

import { WindowLinkIcon } from "../assets/icons/WindowLink";

export const TzktLink = ({ url, ...props }: { url: string } & IconProps) => (
  <a data-testid="tzkt-link" href={url} rel="noopener noreferrer" target="_blank">
    <WindowLinkIcon {...props} />
  </a>
);
