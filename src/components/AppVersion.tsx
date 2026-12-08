import packageInfo from "../../package.json";

export const AppVersion = ({
  className,
  short = false,
}: {
  className?: string;
  short?: boolean;
}) => {
  const versionInfo = short ? packageInfo.version : `Amami v${packageInfo.version}`;

  return <p className={className ?? "text-gray-450"}>{versionInfo}</p>;
};
