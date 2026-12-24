import { Button } from "@amami/components";
import { useSelectedNetwork } from "@amami/state";
import { getObjktUrl } from "@amami/tezos";
import { type PropsWithChildren } from "react";

import { ExternalLink } from "../ExternalLink";

const SIZES = {
  md: {
    heading: "xl",
    description: "md",
    button: "md",
  },
  lg: {
    heading: "3xl",
    description: "xl",
    button: "lg",
  },
} as const;
type AvailableSizes = keyof typeof SIZES;

export const NoItems = ({
  title,
  description,
  children,
  size,
}: PropsWithChildren<{ title: string; description: string; size: AvailableSizes }>) => (
  <div className="
    flex items-center justify-center select-none block-full inline-full
  ">
    <div className="p-7.5" data-testid="empty-state-message">
      <h2
        className={`
          mbe-2.5 text-center font-semibold
          ${size === "lg" ? `text-3xl` : `text-xl`}
        `}
      >
        {title}
      </h2>
      <p
        className={`
          mbe-7.5 text-center text-text-muted
          ${size === "lg" ? "text-xl" : `text-base`}
        `}
      >
        {description}
      </p>
      <div className="flex items-center justify-center">{children}</div>
    </div>
  </div>
);

export const NoOperations = ({ size }: { size: AvailableSizes }) => (
  <NoItems
    description="Your operations history will appear here..."
    size={size}
    title="No operations to show"
  />
);

export const NoNFTs = ({ size }: { size: AvailableSizes }) => {
  const network = useSelectedNetwork();

  return (
    <NoItems
      description="Your NFT collection will appear here..."
      size={size}
      title="No NFTs to show"
    >
      <ExternalLink data-testid="buy-nft-button" href={getObjktUrl(network)}>
        <Button size={SIZES[size].button}>Buy your first NFT</Button>
      </ExternalLink>
    </NoItems>
  );
};

export const NoTokens = ({ size }: { size: AvailableSizes }) => (
  <NoItems
    description="All of your tokens will appear here..."
    size={size}
    title="No tokens to show"
  />
);
