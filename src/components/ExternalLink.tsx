import { cn } from "@amami/components";
import { type ComponentProps, type PropsWithChildren } from "react";

export const ExternalLink = ({
  href,
  children,
  className,
  ...props
}: PropsWithChildren<{ href: string } & ComponentProps<"a">>) => (
  <a
    href={href}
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
