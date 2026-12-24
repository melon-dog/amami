import { type PropsWithChildren } from "react";
import { Link } from "react-router";

import { ExternalLinkIcon } from "../../assets/icons";

export const HelpView = () => (
  <div className="flex flex-col block-full">
    <div className="overflow-y-scroll">
      <div className="mbs-4">
        <HelpCard title="Need Help?">
          <HelpLinkRow
            about="Report an Issue"
            externalLink="https://github.com/melon-dog/amami/issues"
            linkDescription="GitHub Issues"
          />

          <HelpLinkRow
            about="Get in touch with the Community"
            externalLink="https://discord.gg/FUQtJzRcNR"
            linkDescription="Discord"
          />
        </HelpCard>

        <HelpCard title="Terms">
          <HelpLinkRow
            about="Read Terms of Service"
            externalLink="https://amami.jtez.xyz/tos"
          />
          <HelpLinkRow
            about="Read Privacy Policy"
            externalLink="https://amami.jtez.xyz/privacypolicy"
          />
        </HelpCard>
      </div>
    </div>
  </div>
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
  <Link
    className="
      block border-bs border-border text-text
      first:border-transparent
    "
    rel="noopener noreferrer"
    target="_blank"
    to={externalLink}
  >
    <div className="
      flex items-center justify-between gap-3 px-5 py-3.5 transition-colors
      hover:bg-surface-raised
    ">
      <h2 className="text-sm leading-[1.2] font-semibold">{about}</h2>

      <div className="flex items-center">
        {linkDescription && <p className="me-1 text-sm text-text-muted">{linkDescription}</p>}
        <ExternalLinkIcon className="block-4 inline-4" />
      </div>
    </div>
  </Link>
);

const HelpCard = ({ title, children }: PropsWithChildren<{ title: string }>) => (
  <div className="mbe-6 max-inline-137.5" data-testid="help-card">
    <h2 className="
      mbe-2 text-xs font-semibold tracking-[0.08em] text-text-subtle uppercase
    ">
      {title}
    </h2>
    <div className="overflow-hidden rounded-lg bg-gray-900/90 shadow-xs">{children}</div>
  </div>
);
