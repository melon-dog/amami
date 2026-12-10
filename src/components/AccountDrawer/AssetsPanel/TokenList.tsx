import {
  type FA12TokenBalance,
  type FA2TokenBalance,
  fullId,
  tokenPrettyAmount,
} from "@amami/core";
import { type RawPkh } from "@amami/tezos";

import { ViewAllLink } from "./ViewAllLink";
import { TokenIcon } from "../../../assets/icons";
import { TokenNameWithIcon } from "../../../views/tokens/TokenNameWithIcon";
import { NoTokens } from "../../NoItems";

const MAX_TOKENS_SIZE = 20;

/**
 * List of {@link TokenTile} to be displayed in the account drawer.
 *
 * Limits the number of displayed tokens to {@link MAX_TOKENS_SIZE}.
 *
 * @param owner - Address of the account for which the drawer was opened.
 * @param tokens - List of owner's tokens.
 */
export const TokenList = ({
  owner,
  tokens,
}: {
  owner: RawPkh;
  tokens: Array<FA12TokenBalance | FA2TokenBalance>;
}) => {
  if (tokens.length === 0) {
    return <NoTokens size="md" />;
  }

  const chunk = tokens.slice(0, MAX_TOKENS_SIZE);

  return (
    <div>
      {chunk.map(token => (
        <TokenTile key={fullId(token)} token={token} />
      ))}
      {tokens.length > MAX_TOKENS_SIZE && <ViewAllLink owner={owner} to="/tokens" />}
    </div>
  );
};

/**
 * Token tile to be displayed in the account drawer.
 *
 * Contains icon, token name with verification icon & balance.
 *
 * @param token - Token to be displayed.
 */
const TokenTile = ({ token }: { token: FA12TokenBalance | FA2TokenBalance }) => {
  const prettyAmount = tokenPrettyAmount(token.balance, token, { showSymbol: false });
  return (
    <div className="flex items-center justify-around border-be block-20" data-testid="token-tile">
      <div className="flex flex-1 items-center">
        <TokenIcon className="rounded-sm bg-gray-500 inline-9.5" contract={token.contract} />
        <div className="ms-4">
          <TokenNameWithIcon className="font-semibold" data-testid="token-name" token={token} />
        </div>
      </div>
      <h2 className="font-mono text-lg font-semibold" data-testid="token-balance">
        {prettyAmount}
      </h2>
    </div>
  );
};
