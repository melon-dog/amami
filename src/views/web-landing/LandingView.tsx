import { DownloadIcon } from "../../assets/icons/Download";
import { usePageTitle } from "../../hooks/usePageTitle";
import { ButtonLink, Separator, WEB_PAGE_GLOW } from "../web-ui";
import { DOWNLOADS_PATH } from "./downloads-page/constants";
import { LandingDownloads } from "./LandingDownloads";
import { LandingFeatures } from "./LandingFeatures";
import { LandingWalletPreview } from "./LandingWalletPreview";
import { WebFooter } from "./WebFooter";
import { WebHeader } from "./WebHeader";

export const LandingView = () => {
  usePageTitle("Amami — A feature-rich Tezos desktop wallet");

  return (
    <div className="bg-surface min-block-screen" style={{ background: WEB_PAGE_GLOW }}>
      <WebHeader />
      <div className="mx-auto flex flex-col px-6 pbe-12 max-inline-280">
        <main className="flex-1">
          <section className="
            mbs-12 grid grid-cols-1 items-center gap-10
            lg:grid-cols-[1fr_1.15fr]
          ">
            <div>
              <p className="
                font-standard text-xs tracking-widest text-primary-light
                uppercase
              ">
                Self-custodial · Tezos · Desktop
              </p>
              <h1 className="
                mbs-4 text-3xl/10 font-semibold text-text
                sm:text-4xl/12
              ">
                A Powerful Tezos wallet
              </h1>
              <p className="mbs-3 text-lg font-semibold text-text">
                Self-custodial Tezos wallet for the desktop
              </p>
              <Separator className="mbs-5 mbe-5 max-inline-100" />
              <p className="
                text-sm/6 text-pretty text-text-muted max-inline-130
              ">
                Manage HD accounts, multi-signature contracts, Ledger devices, staking, NFTs,
                and batch operations locally. Your keys stay encrypted on your machine, with
                no telemetry or tracking.
              </p>

              <div className="mbs-8 flex flex-wrap items-center gap-3">
                <ButtonLink
                  href="#download"
                  leftIcon={<DownloadIcon className="block-4 inline-4" stroke="currentColor" />}
                  size="lg"
                >
                  Download Amami
                </ButtonLink>
                <ButtonLink href={DOWNLOADS_PATH} size="lg" variant="secondary">
                  Browse all packages
                </ButtonLink>
              </div>

              <p className="mbs-4 font-standard text-xs text-text-subtle">
                Open source · Local encryption · No telemetry · Ledger &amp; multisig
              </p>
            </div>

            <LandingWalletPreview />
          </section>

          <LandingDownloads />

          <LandingFeatures />
        </main>

        <WebFooter />
      </div>
    </div>
  );
};
