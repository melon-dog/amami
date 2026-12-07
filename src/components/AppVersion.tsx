import packageInfo from "../../package.json";

export const AppVersion = ({
  className,
  isCollapsed,
}: {
  className?: string;
  isCollapsed?: boolean;
}) => {
  const versionInfo = isCollapsed ? packageInfo.version : `Amami v${packageInfo.version}`;

  return <p className={className ?? "text-gray-450"}>{versionInfo}</p>;
};
