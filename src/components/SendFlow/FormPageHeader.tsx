import { Dialog } from "@amami/components";
import { type PropsWithChildren } from "react";

export const HeaderWrapper = ({
  children,
  className,
}: PropsWithChildren<{ className?: string }>) => (
  <div className={`
    pbe-8 text-center
    ${className ?? ""}
  `}>{children}</div>
);

export const FormPageHeader = ({
  title = "Send",
  subTitle = "Send one or insert into batch",
}: {
  title?: string;
  subTitle?: string;
}) => (
  <HeaderWrapper>
    <h2 className="text-2xl font-semibold">{title}</h2>
    <p className="mbs-2.5 text-center text-sm text-gray-400">{subTitle}</p>
    <Dialog.CloseTrigger aria-label="Close" />
  </HeaderWrapper>
);
