import BackgroundImage from "../../assets/onboarding/background_image.png";
import { DownloadIcon } from "../../assets/icons/Download";
import { MAKI_BRAND_COLOR, MakiIcon } from "../../assets/icons/Maki";
import { usePageTitle } from "../../hooks/usePageTitle";
import { ButtonLink, Separator } from "../web-ui";

const RELEASES_URL = "https://github.com/melon-dog/amami/releases/latest";

export const LandingView = () => {
  usePageTitle("Amami — A feature-rich Tezos desktop wallet");

  return (
    <main
      className="flex items-center justify-center bg-cover p-6 min-block-screen"
      style={{ backgroundImage: `url(${BackgroundImage})` }}
    >
      <section
        className="
          rounded-lg border border-gray-700 bg-gray-900 p-8 text-center
          shadow-[0px_0px_30px_rgba(0,0,0,0.30)] inline-full max-inline-120
          sm:p-10
        "
      >
        <MakiIcon
          aria-hidden="true"
          className="mx-auto mbe-6 block-20 inline-20"
          fishColor={MAKI_BRAND_COLOR}
        />
        <h1 className="text-3xl font-semibold">Amami</h1>
        <Separator className="mx-auto mbs-5 mbe-5 max-inline-100" />
        <p className="text-pretty text-gray-400">
          A feature-rich, self-custodial Tezos wallet for the desktop. Your keys stay encrypted on
          your machine.
        </p>

        <ButtonLink
          className="mbs-8 inline-full"
          href={RELEASES_URL}
          leftIcon={<DownloadIcon className="block-4 inline-4" stroke="currentColor" />}
          rel="noreferrer noopener"
          size="lg"
          target="_blank"
        >
          Download Amami
        </ButtonLink>

        <p className="mbs-4 text-xs text-gray-450">Linux · macOS · Windows</p>
      </section>
    </main>
  );
};
