import { Spinner } from "@amami/components";
import { prettyTezAmount } from "@amami/tezos";

export const SignPageFee = ({
  fee,
  isLoading = false,
}: {
  fee: string | number;
  isLoading?: boolean;
}) => (
  <div className="flex items-center block-5">
    {isLoading ? (
      <span className="flex items-center block-5" data-testid="fee-loading">
        <Spinner className="opacity-60" />
      </span>
    ) : (
      <>
        <h2 className="me-1 text-sm font-semibold text-text-subtle">Fee:</h2>
        <p className="text-sm text-text-muted" data-testid="fee">
          {prettyTezAmount(fee)}
        </p>
      </>
    )}
  </div>
);
