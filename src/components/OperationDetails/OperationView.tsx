import { type Operation, thumbnailUri, tokenNameSafe, tokenUri } from "@amami/core";
import { useGetToken, useSelectedNetwork } from "@amami/state";
import { getIPFSurl, prettyTezAmount } from "@amami/tezos";
import { CustomError } from "@amami/utils";
import { AspectRatio, Image } from "@amami/components";

import { tokenTitle } from "./tokenTitle";
import { BakerIcon, OutgoingArrow } from "../../assets/icons";
import { Tooltip } from "../ui/tooltip";
import { safeExternalHref } from "../../utils/safe-external-href";

export const OperationView = ({ operation }: { operation: Operation }) => {
  const getToken = useGetToken();
  const network = useSelectedNetwork();

  switch (operation.type) {
    case "tez":
      return (
        <div className="flex gap-2">
          <OutgoingArrow />
          <h2 className="font-mono text-sm font-semibold">
            {prettyTezAmount(operation.amount)}
          </h2>
        </div>
      );

    case "fa1.2":
    case "fa2": {
      const token = getToken(operation.contract.pkh, operation.tokenId);
      if (token?.type === "nft") {
        return (
          <div className="flex">
            <OutgoingArrow className="me-2" />
            {Number(operation.amount) > 1 && (
              <>
                <h2 className="text-sm font-semibold text-gray-450">x{operation.amount}</h2>
                &nbsp;
              </>
            )}
            <h2 className="text-sm font-semibold">
              <Tooltip
                content={
                  <AspectRatio className="block-42.5 inline-42.5" ratio={1}>
                    <Image src={getIPFSurl(thumbnailUri(token))} />
                  </AspectRatio>
                }
                contentProps={{
                  padding: "8px",
                  background: "var(--color-gray-700)",
                  border: "1px solid",
                  borderColor: "var(--color-gray-500)",
                  borderRadius: "8px",
                }}
                openDelay={300}
              >
                <a
                  data-testid="link"
                  href={safeExternalHref(tokenUri(token, network))}
                  rel="noopener noreferrer"
                  target="_blank"
                >
                  {tokenNameSafe(token)}
                </a>
              </Tooltip>
            </h2>
          </div>
        );
      }

      return (
        <div className="flex gap-2">
          <OutgoingArrow />
          <h2 className="text-sm font-semibold">
            <a
              data-testid="link"
              href={token ? safeExternalHref(tokenUri(token, network)) : undefined}
              rel="noopener noreferrer"
              target="_blank"
            >
              {tokenTitle(token, operation.amount)}
            </a>
          </h2>
        </div>
      );
    }
    case "delegation":
      return (
        <div className="flex gap-2">
          <BakerIcon />
          <h2 className="text-sm font-semibold">Delegate</h2>
        </div>
      );

    case "undelegation":
      return (
        <div className="flex gap-2">
          <BakerIcon />
          <h2 className="text-sm font-semibold">End Delegation</h2>
        </div>
      );

    case "stake":
      return (
        <div className="flex gap-2">
          <BakerIcon />
          <h2 className="text-sm font-semibold">
            Stake: <span className="font-mono">{prettyTezAmount(operation.amount)}</span>
          </h2>
        </div>
      );

    case "unstake":
      return (
        <div className="flex gap-2">
          <BakerIcon />
          <h2 className="text-sm font-semibold">
            Unstake: <span className="font-mono">{prettyTezAmount(operation.amount)}</span>
          </h2>
        </div>
      );

    case "finalize_unstake":
      return (
        <div className="flex gap-2">
          <BakerIcon />
          <h2 className="text-sm font-semibold">Finalize Unstake</h2>
        </div>
      );

    case "contract_origination":
    case "contract_call":
      throw new CustomError(`${operation.type} is not supported yet`);
  }
};
