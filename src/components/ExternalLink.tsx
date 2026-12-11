import { cn } from "@amami/components";
import { type ComponentProps, type PropsWithChildren } from "react";

import { safeExternalHref } from "../utils/safe-external-href";

export const ExternalLink = ({
  href,
  children,
  className,
  ...props
}: PropsWithChildren<{ href: string } & ComponentProps<"a">>) => (
  <a
    href={safeExternalHref(href)}
    rel="noopener noreferrer"
    role="link"
    target="_blank"
    {...props}
    className={cn(`
      flex items-center
      hover:no-underline
    `, className)}
  >
    {children}
  </a>
);
