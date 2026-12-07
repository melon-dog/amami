import { Skeleton } from "@amami/components";

const DESKTOP_PAGE_SIZE = 8;

export const NftsSkeleton = () => (
  <div
    aria-label="Loading NFTs"
    className="flex flex-1 flex-col min-block-0"
    data-testid="nfts-skeleton"
    role="status"
  >
    <div className="flex-1 overflow-hidden min-block-0">
      <div className="
        grid shrink-0 grid-cols-2 grid-rows-2 gap-4 block-full inline-full
        min-block-0
        lg:grid-cols-4
      ">
        {Array.from({ length: DESKTOP_PAGE_SIZE }, (_, index) => (
          <div className="flex flex-col rounded-lg min-block-0" key={index}>
            <div className="
              flex flex-1 flex-col rounded-lg border border-transparent
              bg-gray-900 p-4 min-block-0
            ">
              <div className="
                @container-size flex flex-1 items-center justify-center
                min-block-0
              ">
                <Skeleton className="
                  aspect-square rounded-sm block-[min(100cqw,100cqh)]
                  inline-[min(100cqw,100cqh)]
                " />
              </div>
              <div className="mbs-3.75 mbe-2">
                <Skeleton className="rounded-sm block-4 inline-24" />
              </div>
              <Skeleton className="rounded-lg block-6 inline-24" />
            </div>
          </div>
        ))}
      </div>
    </div>

    <div className="mbs-6 mbe-4 flex shrink-0 items-center justify-center gap-3">
      <Skeleton className="rounded-full block-8 inline-8" />
      <Skeleton className="rounded-sm block-4 inline-12.5" />
      <Skeleton className="rounded-full block-8 inline-8" />
    </div>
  </div>
);
