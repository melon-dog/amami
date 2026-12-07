import { DownloadIcon } from "../../assets/icons/Download";
import { ExternalLinkIcon } from "../../assets/icons/ExternalLink";
import { MAKI_BRAND_COLOR, MakiIcon } from "../../assets/icons/Maki";
import { usePageTitle } from "../../hooks/usePageTitle";
import { FONT_LICENSE_URL, MIT_LICENSE_URL } from "../legal/constants";
import { LegalLink } from "../legal/legal-components";
import { AppVersion, ButtonLink, MAINNET_GRADIENT, Separator } from "../web-ui";
import { LandingFeatures } from "./LandingFeatures";
import { LandingWalletPreview } from "./LandingWalletPreview";

const GITHUB_URL = "https://github.com/melon-dog/amami";
const ISSUES_URL = "https://github.com/melon-dog/amami/issues";
const RELEASES_URL = "https://github.com/melon-dog/amami/releases/latest";
const DISCORD_URL = "https://discord.gg/FUQtJzRcNR";

export const LandingView = () => {
  usePageTitle("Amami — A feature-rich Tezos desktop wallet");

  return (
    <div className="bg-black min-block-screen" style={{ background: MAINNET_GRADIENT }}>
      <div className="mx-auto flex flex-col px-6 pbe-12 max-inline-280">
        <header>
          <div className="flex items-center justify-between block-22">
            <div className="flex items-center gap-3">
              <MakiIcon
                aria-hidden="true"
                className="rounded-lg bg-white block-9.5 inline-9.5"
                fishColor={MAKI_BRAND_COLOR}
              />
              <div className="flex items-baseline gap-2">
                <span className="text-xl font-semibold">Amami</span>
                <AppVersion className="text-xs text-gray-450" isCollapsed />
              </div>
            </div>

            <div className="flex items-center gap-3">
              <ButtonLink
                href={GITHUB_URL}
                rel="noreferrer noopener"
                rightIcon={<ExternalLinkIcon className="block-3.5 inline-3.5" />}
                size="sm"
                target="_blank"
                variant="tertiary"
              >
                GitHub
              </ButtonLink>
              <ButtonLink
                href={RELEASES_URL}
                leftIcon={<DownloadIcon className="block-3.5 inline-3.5" stroke="currentColor" />}
                rel="noreferrer noopener"
                size="sm"
                target="_blank"
              >
                Download
              </ButtonLink>
            </div>
          </div>
          <Separator />
        </header>

        <main className="flex-1">
          <section className="
            mbs-12 grid grid-cols-1 items-center gap-10
            lg:grid-cols-[1fr_1.15fr]
          ">
            <div>
              <h1 className="
                text-3xl/10 font-semibold
                sm:text-4xl/12
              ">
                Amami
              </h1>
              <p className="mbs-2 text-lg font-semibold text-gray-200">
                Self-custodial Tezos wallet for the desktop
              </p>
              <Separator className="mbs-5 mbe-5 max-inline-100" />
              <p className="text-sm/6 text-pretty text-gray-400 max-inline-130">
                A feature-rich, self-custodial Tezos wallet for the desktop. Manage HD accounts,
                multi-signature contracts, Ledger devices, staking, NFTs, and batch operations
                locally. Your keys stay encrypted on your machine, with no telemetry or tracking.
              </p>

              <div className="mbs-8 flex flex-wrap items-center gap-3">
                <ButtonLink
                  href={RELEASES_URL}
                  leftIcon={<DownloadIcon className="block-4 inline-4" stroke="currentColor" />}
                  rel="noreferrer noopener"
                  size="lg"
                  target="_blank"
                >
                  Download Amami
                </ButtonLink>
                <ButtonLink
                  href={GITHUB_URL}
                  rel="noreferrer noopener"
                  rightIcon={<ExternalLinkIcon className="block-4 inline-4" />}
                  size="lg"
                  target="_blank"
                  variant="tertiary"
                >
                  Source on GitHub
                </ButtonLink>
              </div>

              <p className="mbs-4 text-xs text-gray-450">
                Linux · macOS · Windows
              </p>
            </div>

            <LandingWalletPreview />
          </section>

          <LandingFeatures />
        </main>

        <footer className="mbs-16">
          <Separator className="mbe-6" />
          <div className="
            flex flex-col justify-between gap-4 text-xs text-gray-450
            sm:flex-row sm:items-center
          ">
            <p>
              Amami is open source under the{" "}
              <LegalLink href={MIT_LICENSE_URL}>MIT License</LegalLink>.
            </p>
            <nav aria-label="Footer" className="
              flex flex-wrap items-center gap-5
            ">
              <LegalLink href="/tos">Terms of Service</LegalLink>
              <LegalLink href="/privacypolicy">Privacy Policy</LegalLink>
              <LegalLink href={ISSUES_URL}>Report an Issue</LegalLink>
              <LegalLink href={DISCORD_URL}>Discord</LegalLink>
            </nav>
          </div>
        </footer>
      </div>
    </div>
  );
};
