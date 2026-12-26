import { type PropsWithChildren } from "react";

export const LegalLink = ({ children, href }: PropsWithChildren<{ href: string }>) => {
  const isExternal = /^https?:/.test(href);

  return (
    <a
      className="
        text-primary underline underline-offset-2
        hover:text-primary-light
      "
      href={href}
      rel={isExternal ? "noopener noreferrer" : undefined}
      target={isExternal ? "_blank" : undefined}
    >
      {children}
    </a>
  );
};
