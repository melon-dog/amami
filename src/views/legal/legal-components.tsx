import { type PropsWithChildren, type ReactNode } from "react";

import { ArrowLeftIcon } from "../../assets/icons/ArrowLeft";
import { MAKI_BRAND_COLOR, MakiIcon } from "../../assets/icons/Maki";
import { usePageTitle } from "../../hooks/usePageTitle";
import { ButtonLink, CONTENT_GLOW, Separator } from "../web-ui";
import { WebFooter } from "../web-landing/WebFooter";
import { WebHeader } from "../web-landing/WebHeader";
import { LEGAL_LAST_UPDATED } from "./constants";

export { LegalLink } from "./LegalLink";

export const LegalSection = ({ children, title }: PropsWithChildren<{ title: string }>) => (
  <section>
    <h2 className="mbe-3 text-lg font-semibold text-text">{title}</h2>
    <div className="space-y-3">{children}</div>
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
    overflow-x-auto rounded-lg border border-border bg-surface p-4 font-mono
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
}: PropsWithChildren<{ subtitle: string; title: string; showLastUpdated?: boolean }>) => {
  usePageTitle(`${title} — Amami`);

  return (
    <div className="bg-surface min-block-screen" style={{ background: CONTENT_GLOW }}>
      <WebHeader />
      <div className="mx-auto px-6 pbe-12 max-inline-208">
        <ButtonLink
          className="mbs-6"
          href="/"
          leftIcon={<ArrowLeftIcon className="block-4 inline-4" stroke="currentColor" />}
          size="sm"
          variant="ghost"
        >
          Back to Amami
        </ButtonLink>

        <article className="
          rounded-lg border border-border bg-card p-6
          sm:p-10
        ">
          <MakiIcon
            aria-hidden="true"
            className="block-12 inline-12"
            fishColor={MAKI_BRAND_COLOR}
          />
          <h1 className="mbs-6 text-3xl font-semibold">{title}</h1>
          <p className="mbs-3 text-sm text-text-muted">{subtitle}</p>
          {showLastUpdated && (
            <p className="mbs-2 text-xs text-text-subtle">Last updated: {LEGAL_LAST_UPDATED}</p>
          )}
          <Separator className="mbs-6 mbe-8" />

          <div className="space-y-8 text-sm/6 text-text">{children}</div>
        </article>

        <WebFooter />
      </div>
    </div>
  );
};
