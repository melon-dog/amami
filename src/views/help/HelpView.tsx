import { ExternalLinkIcon } from "../../assets/icons";
import { ExternalLink } from "../../components/ExternalLink";
import { PageContent } from "../../components/PageContent";
import { SectionCard } from "../../components/SectionCard";
import { DISCORD_URL, ISSUES_URL, PRIVACY_POLICY_URL, TERMS_OF_SERVICE_URL } from "../urls";

export const HelpView = () => (
  <PageContent>
    <div className="mbs-4">
        <SectionCard data-testid="help-card" title="Need Help?">
          <HelpLinkRow
            about="Report an Issue"
            externalLink={ISSUES_URL}
            linkDescription="GitHub Issues"
          />

          <HelpLinkRow
            about="Get in touch with the Community"
            externalLink={DISCORD_URL}
            linkDescription="Discord"
          />
        </SectionCard>

        <SectionCard data-testid="help-card" title="Terms">
          <HelpLinkRow about="Read Terms of Service" externalLink={TERMS_OF_SERVICE_URL} />
          <HelpLinkRow about="Read Privacy Policy" externalLink={PRIVACY_POLICY_URL} />
        </SectionCard>
    </div>
  </PageContent>
);

const HelpLinkRow = ({
  about,
  externalLink,
  linkDescription,
}: {
  about: string;
  externalLink: string;
  linkDescription?: string;
}) => (
  <ExternalLink
    className="
      border-bs border-border text-text
      first:border-transparent
    "
    href={externalLink}
  >
    <div className="
      flex flex-1 items-center justify-between gap-3 px-5 py-3.5
      transition-colors
      hover:bg-surface-raised
    ">
      <h2 className="text-sm/tight font-semibold">{about}</h2>

      <div className="flex items-center">
        {linkDescription && <p className="me-1 text-sm text-text-muted">{linkDescription}</p>}
        <ExternalLinkIcon className="block-4 inline-4" />
      </div>
    </div>
  </ExternalLink>
);
