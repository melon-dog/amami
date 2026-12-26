import { type PropsWithChildren, type ReactNode } from "react";

import { usePageTitle } from "../../hooks/usePageTitle";
import { Separator, WEB_PAGE_GLOW } from "../web-ui";
import { WebFooter } from "../web-landing/WebFooter";
import { WebHeader } from "../web-landing/WebHeader";
import { LEGAL_LAST_UPDATED } from "./constants";

export { LegalLink } from "./LegalLink";

export const LegalSection = ({ children, title }: PropsWithChildren<{ title: string }>) => (
  <section className="
    grid grid-cols-1 gap-3
    md:grid-cols-[200px_1fr] md:gap-10
  ">
    <h2 className="text-base font-semibold text-text">{title}</h2>
    <div className="space-y-3 text-sm/6 text-text max-inline-165">{children}</div>
  </section>
);

export const LegalList = ({ items }: { items: ReactNode[] }) => (
  <ul className="list-disc space-y-1 ps-5">
    {items.map((item, index) => (
      <li key={index}>{item}</li>
    ))}
  </ul>
);

export const CodeSample = ({ children }: PropsWithChildren) => (
  <pre className="
    overflow-x-auto rounded-lg border border-border bg-card p-4 font-mono
    text-xs/5
  ">
    <code>{children}</code>
  </pre>
);

export const LegalPage = ({
  children,
  showLastUpdated = true,
  subtitle,
  title,
}: PropsWithChildren<{
  showLastUpdated?: boolean;
  subtitle: string;
  title: string;
}>) => {
  usePageTitle(`${title} — Amami`);

  return (
    <div className="bg-surface min-block-screen" style={{ background: WEB_PAGE_GLOW }}>
      <WebHeader />
      <div className="mx-auto flex flex-col px-6 pbe-12 max-inline-280">
        <main className="flex-1">
          <header className="mbs-12 mbe-10">
            <h1 className="
              text-3xl/10 font-semibold text-text
              sm:text-4xl/12
            ">
              {title}
            </h1>
            <p className="mbs-3 text-sm/6 text-text-muted max-inline-165">{subtitle}</p>
            {showLastUpdated && (
              <p className="mbs-2 text-xs text-text-subtle">Last updated: {LEGAL_LAST_UPDATED}</p>
            )}
          </header>

          <Separator />

          <div className="mbs-10 space-y-10">{children}</div>
        </main>

        <WebFooter />
      </div>
    </div>
  );
};
