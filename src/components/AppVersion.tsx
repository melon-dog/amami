import packageInfo from "../../package.json";

const RELEASE_URL = `https://github.com/melon-dog/amami/releases/tag/v${packageInfo.version}`;

export const AppVersion = ({
  className,
  short = false,
}: {
  className?: string;
  short?: boolean;
}) => {
  const versionInfo = short ? packageInfo.version : `v${packageInfo.version}`;

  return (
    <p className={className ?? "text-text-subtle"}>
      <a
        className="
          font-mono transition-colors select-none
          hover:text-text
        "
        href={RELEASE_URL}
        rel="noopener noreferrer"
        target="_blank"
      >
        {versionInfo}
      </a>
    </p>
  );
};
