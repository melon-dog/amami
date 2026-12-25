import { type ComponentProps } from "react";
import { type RawPkh } from "@amami/tezos";

import { Link as ReactRouterLink } from "react-router";

import { RefreshClockIcon } from "../../../assets/icons";

/**
 * Simple link to view all account's assets for one of categories.
 *
 * @param to - route to navigate to (/nfts, /tokens, etc.).
 * @param owner - address of the account for which the drawer was opened.
 */
export const ViewAllLink = ({
  to,
  owner,
  ...props
}: { to: string; owner: RawPkh } & ComponentProps<"div">) => (
  <div {...props} className={`
    flex items-center justify-center
    ${props.className ?? ""}
  `}>
    <ReactRouterLink
      className="
        stroke-text-subtle text-text
        hover:stroke-primary hover:text-primary
      "
      to={`${to}?accounts=${owner}`}
    >
      <RefreshClockIcon className="inline stroke-inherit" />
      <p className="inline text-sm">&nbsp;View All</p>
    </ReactRouterLink>
  </div>
);
