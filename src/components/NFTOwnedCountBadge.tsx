import { cn } from "@amami/components";

/**
 * Badge that shows how many copies of an NFT the user owns.
 *
 * Must be rendered inside a positioned element that wraps the NFT image, so it
 * is anchored to the image instead of relying on the static position of the
 * surrounding card.
 */
export const NFTOwnedCountBadge = ({
  balance,
  className,
}: {
  balance: string;
  className?: string;
}) => {
  if (Number(balance) <= 1) {
    return null;
  }

  return (
    <p
      className={cn(
        `
          absolute z-3 inline-flex items-center rounded-lg
          bg-[rgba(33,33,33,0.75)] px-2 font-mono text-xs
        `,
        className
      )}
      data-testid="nft-owned-count"
    >
      x{balance}
    </p>
  );
};
