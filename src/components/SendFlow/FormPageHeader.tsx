import { Dialog } from "@amami/components";
import { useSelectedNetwork } from "@amami/state";
import { type PropsWithChildren } from "react";

import { capitalize } from "@amami/utils";

import { OutgoingArrow } from "../../assets/icons";

export const HeaderWrapper = ({
  children,
  className,
  compact = false,
}: PropsWithChildren<{ className?: string; compact?: boolean }>) => (
  <div className={`
    ${compact ? "pbe-4" : "pbe-8"} text-center
    ${className ?? ""}
  `}>{children}</div>
);

export const FormPageHeader = ({
  title = "Send",
  subTitle = "Send one or insert into batch",
  showNetwork = false,
}: {
  title?: string;
  subTitle?: string;
  showNetwork?: boolean;
}) => (
  <HeaderWrapper compact={showNetwork}>
    {showNetwork ? (
      <div className="flex items-center gap-3 text-start">
        <div className="
          flex shrink-0 items-center justify-center rounded-lg bg-gray-800
          block-11 inline-11
        ">
          <OutgoingArrow aria-hidden="true" />
        </div>
        <div className="flex-1 min-inline-0 pe-8">
          <h2 className="text-2xl font-semibold">{title}</h2>
          <p className="mbs-1 text-sm text-gray-400">{subTitle}</p>
        </div>
      </div>
    ) : (
      <>
        <h2 className="text-2xl font-semibold">{title}</h2>
        <p className="mbs-2.5 text-center text-sm text-gray-400">{subTitle}</p>
      </>
    )}
    {showNetwork && <SelectedNetworkLabel />}
    <Dialog.CloseTrigger aria-label="Close" />
  </HeaderWrapper>
);

const SelectedNetworkLabel = () => {
  const network = useSelectedNetwork();

  return (
    <div className="
      mbs-3 flex items-center justify-between rounded-md bg-gray-800 px-3 py-2
    ">
      <span className="font-mono text-xs text-gray-400">Network</span>
      <span className="text-sm font-medium text-gray-200" data-testid="network">
        {capitalize(network.name)}
      </span>
    </div>
  );
};
