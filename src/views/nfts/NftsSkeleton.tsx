import { Skeleton } from "@amami/components";

const SKELETON_COUNT = 20;

export const NftsSkeleton = () => (
  <div
    aria-label="Loading NFTs"
    className="mbe-6 flex-1 overflow-y-auto pe-6 min-block-0"
    data-testid="nfts-skeleton"
    role="status"
  >
    <div className="
      grid grid-cols-2 content-start gap-4
      lg:grid-cols-5
    ">
      {Array.from({ length: SKELETON_COUNT }, (_, index) => (
        <Skeleton className="aspect-square rounded-lg" key={index} />
      ))}
    </div>
  </div>
);