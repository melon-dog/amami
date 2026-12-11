import { useSelectedNetwork } from "@amami/state";
import { type ComponentProps, type PropsWithChildren } from "react";
import { safeExternalUrl } from "../../utils/helpers";

// Following types prevent passing both hash and id props
type OperationHashProps = {
  hash: string;
  counter?: number;
  transactionId?: never;
  originationId?: never;
  migrationId?: never;
};

type OperationIdProps = {
  hash?: never;
  counter?: never;
  transactionId?: number;
  originationId?: number;
  migrationId?: number;
};

type Props = OperationHashProps | OperationIdProps;

export const TzktLink = ({
  hash,
  counter,
  transactionId,
  originationId,
  migrationId,
  children,
  ...props
}: PropsWithChildren<Props & ComponentProps<"a">>) => {
  const { tzktExplorerUrl } = useSelectedNetwork();
  let url: string | undefined = safeExternalUrl(tzktExplorerUrl);

  if (hash) {
    url = safeExternalUrl(tzktExplorerUrl, counter === undefined ? [hash] : [hash, counter]);
  } else if (migrationId) {
    url = safeExternalUrl(tzktExplorerUrl, ["migrations", migrationId]);
  } else if (originationId) {
    url = safeExternalUrl(tzktExplorerUrl, ["originations", originationId]);
  } else if (transactionId) {
    url = safeExternalUrl(tzktExplorerUrl, ["transactions", transactionId]);
  } else {
    console.warn("No id provided to TzktLink");
  }

  return (
    <a data-testid="tzkt-link" href={url} {...props} rel="noopener noreferrer" target="_blank">
      {children}
    </a>
  );
};
