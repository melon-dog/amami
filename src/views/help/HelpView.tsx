import { type PropsWithChildren } from "react";
import { Link } from "react-router";

import { ExternalLinkIcon } from "../../assets/icons";
import { ClickableCard } from "../../components/ClickableCard";

export const HelpView = () => (
  <div className="grid grid-cols-[1fr_1fr] gap-1 block-full">
    <div className="mbs-1">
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
        <HelpLinkRow about="Read Terms of Service" externalLink="https://amami.jtez.xyz/tos" />
        <HelpLinkRow
          about="Read Privacy Policy"
          externalLink="https://amami.jtez.xyz/privacypolicy"
        />
      </HelpCard>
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
  <Link rel="noopener noreferrer" target="_blank" to={externalLink}>
    <ClickableCard className="cursor-pointer" isSelected={false}>
      <div className="flex items-center justify-between">
        <h2 className="text-sm leading-[1.2] font-semibold">{about}</h2>

        <div className="flex items-center">
          {linkDescription && <p className="me-1 text-sm text-gray-400">{linkDescription}</p>}
          <ExternalLinkIcon className="block-4 inline-4" />
        </div>
      </div>
    </ClickableCard>
  </Link>
);

const HelpCard = ({ title, children }: PropsWithChildren<{ title: string }>) => (
  <div className="my-2.5" data-testid="help-card">
    <div className="flex">
      <div className="inline-137.5">
        <h2 className="mbe-4 text-lg leading-[1.2] font-semibold">{title}</h2>
        {children}
      </div>
    </div>
  </div>
);
