import { prettyTezAmount } from "@amami/tezos";

export const SignPageFee = ({ fee }: { fee: string | number }) => (
  <div className="flex items-center">
    <h2 className="me-1 text-sm font-semibold text-gray-450">Fee:</h2>
    <p className="text-sm text-gray-400" data-testid="fee">
      {prettyTezAmount(fee)}
    </p>
  </div>
);
