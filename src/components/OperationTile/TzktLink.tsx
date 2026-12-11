import { useSelectedNetwork } from "@amami/state";
import { type ComponentProps, type PropsWithChildren } from "react";
import { compact } from "@amami/utils";

import { safeExternalHref } from "../../utils/safe-external-href";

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
  let url = tzktExplorerUrl;

  if (hash) {
    url = compact([tzktExplorerUrl, hash, counter]).join("/");
  } else if (migrationId) {
    url = `${url}/migrations/${migrationId}`;
  } else if (originationId) {
    url = `${url}/originations/${originationId}`;
  } else if (transactionId) {
    url = `${url}/transactions/${transactionId}`;
  } else {
    console.warn("No id provided to TzktLink");
  }

  return (
    <a
      data-testid="tzkt-link"
      href={safeExternalHref(url)}
      {...props}
      rel="noopener noreferrer"
      target="_blank"
    >
      {children}
    </a>
  );
};
