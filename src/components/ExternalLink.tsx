import { type ComponentProps, type PropsWithChildren } from "react";

export const ExternalLink = ({
  href,
  children,
  ...props
}: PropsWithChildren<{ href: string } & ComponentProps<"a">>) => (
  <a
    href={href}
    rel="noopener noreferrer"
    role="link"
    target="_blank"
    {...props}
    className="
      flex items-center
      hover:no-underline
    "
  >
    {children}
  </a>
);
