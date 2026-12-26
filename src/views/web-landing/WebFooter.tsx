import { FONT_LICENSE_URL, LEGAL_LAST_UPDATED, MIT_LICENSE_URL } from "../legal/constants";
import { LegalLink } from "../legal/LegalLink";
import { DISCORD_URL, ISSUES_URL } from "../urls";
import { Separator } from "../web-ui";
import { GITHUB_REPOSITORY_URL } from "./downloads";

const LABEL_CLASSES = "font-standard tracking-wide text-text-muted uppercase";

export const WebFooter = ({ showLastUpdated = false }: { showLastUpdated?: boolean }) => (
  <footer className="mbs-16">
    <Separator className="mbe-6" />

    <div className="
      flex flex-col justify-between gap-4 text-xs text-text-subtle
      sm:flex-row sm:items-center
    ">
      <div className="space-y-1">
        <p className="flex flex-wrap items-baseline gap-2">
          <span className={LABEL_CLASSES}>License</span>
          <LegalLink href={MIT_LICENSE_URL}>MIT License</LegalLink>
        </p>
        <p className="flex flex-wrap items-baseline gap-2">
          <span className={LABEL_CLASSES}>Fonts</span>
          <LegalLink href={FONT_LICENSE_URL}>SIL Open Font License 1.1</LegalLink>
        </p>
        {showLastUpdated && <p className="mbs-1">Last updated: {LEGAL_LAST_UPDATED}</p>}
      </div>
      <nav aria-label="Footer" className="flex flex-wrap items-center gap-5">
        <LegalLink href="/tos">Terms of Service</LegalLink>
        <LegalLink href="/privacypolicy">Privacy Policy</LegalLink>
        <LegalLink href={GITHUB_REPOSITORY_URL}>GitHub</LegalLink>
        <LegalLink href={ISSUES_URL}>Report an Issue</LegalLink>
        <LegalLink href={DISCORD_URL}>Discord</LegalLink>
      </nav>
    </div>
  </footer>
);
