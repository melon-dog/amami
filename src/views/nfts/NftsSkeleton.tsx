import { Skeleton } from "@amami/components";

const SKELETON_COUNT = 16;

export const NftsSkeleton = () => (
  <div
    aria-label="Loading NFTs"
    className="flex flex-1 flex-col min-block-0"
    data-testid="nfts-skeleton"
    role="status"
  >
    <div className="
      mbe-6 grid grid-cols-2 gap-4
      lg:grid-cols-4
    ">
      {Array.from({ length: SKELETON_COUNT }, (_, index) => (
        <Skeleton className="aspect-square rounded-sm" key={index} />
      ))}
    </div>
  </div>
);
