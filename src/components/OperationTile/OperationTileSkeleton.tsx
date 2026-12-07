import { Separator, Skeleton } from "@amami/components";

type OperationSkeletonMode = "page" | "drawer";

const MODE_CLASSES = {
  page: {
    row: "py-5 block-22.5",
    separator: "mbs-5",
  },
  drawer: {
    row: "block-22.5",
    separator: "my-5",
  },
} as const;

const OperationTileSkeleton = ({ mode }: { mode: OperationSkeletonMode }) => (
  <div className="flex flex-col inline-full">
    <div className="mbe-2.5 flex justify-between">
      <div className="flex items-center">
        <Skeleton className="me-2 rounded-full block-6 inline-6" />
        <Skeleton className="me-2 rounded-sm block-4 inline-24" />
        <Skeleton className="rounded-sm block-3 inline-10" />
      </div>
      <Skeleton className="rounded-sm block-3 inline-16" />
    </div>
    <div className="flex justify-between">
      <div className="flex">
        <Skeleton className="me-3.75 rounded-lg block-6 inline-24" />
        <Skeleton className="rounded-lg block-6 inline-24" />
      </div>
      {mode === "page" && <Skeleton className="rounded-sm block-4 inline-16" />}
    </div>
  </div>
);

export const OperationListSkeleton = ({
  count = 3,
  mode = "page",
}: {
  count?: number;
  mode?: OperationSkeletonMode;
}) => (
  <div aria-label="Loading operations" data-testid="operations-skeleton" role="status">
    {Array.from({ length: count }, (_, index) => (
      <div className={MODE_CLASSES[mode].row} key={index}>
        <OperationTileSkeleton mode={mode} />
        {index < count - 1 && <Separator className={MODE_CLASSES[mode].separator} />}
      </div>
    ))}
  </div>
);
