import { Card, Table, useDynamicModalActions } from "@amami/components";
import {
  type Account,
  type FA12TokenBalance,
  type FA2TokenBalance,
  fullId,
  tokenPrettyAmount,
} from "@amami/core";
import { useAccountTokens } from "@amami/state";
import { formatPkh, parseContractPkh } from "@amami/tezos";

import { TokenNameWithIcon } from "./TokenNameWithIcon";
import { TokenIcon } from "../../assets/icons";
import { AccountBalance } from "../../components/AccountBalance";
import { accountIconGradient } from "../../components/AccountTile/AccountTile";
import { AccountTileIcon } from "../../components/AccountTile/AccountTileIcon";
import { AddressPill } from "../../components/AddressPill/AddressPill";
import { SendButton } from "../../components/SendButton";
import { FormPage as SendTokenFormPage } from "../../components/SendFlow/Token/FormPage";

const Header = ({ account }: { account: Account }) => {
  const { address, label } = account;
  return (
    <div
      className="flex items-center rounded-t-lg px-7.5 block-19.5"
      data-testid="header"
      style={{
        background: accountIconGradient({
          left: "-10px",
          top: "-10px",
          account,
          radius: "100px",
          mainBackgroundColor: "var(--color-gray-800)",
        }),
      }}
    >
      <AccountTileIcon account={account} size="lg" />

      <div className="flex flex-1 justify-between">
        <div className="ms-4" data-testid="account-identifier">
          <h2 className="mbe-1 text-base font-semibold">{label}</h2>
          <p className="text-sm text-gray-300">{formatPkh(address.pkh)}</p>
        </div>
        <div className="flex flex-col-reverse">
          <AccountBalance className="align-bottom" address={account.address.pkh} />
        </div>
      </div>
    </div>
  );
};

export const AccountTokens = ({
  account,
  tokens: tokensProp,
}: {
  account: Account;
  tokens?: (FA12TokenBalance | FA2TokenBalance)[];
}) => {
  const { openWith } = useDynamicModalActions();
  const accountTokens = useAccountTokens(account.address.pkh);
  const tokens = tokensProp ?? accountTokens;

  if (!tokensProp && tokens.length === 0) {
    return null;
  }

  return (
    <Card.Root className="
      mbe-4 overflow-x-auto rounded-b-lg bg-gray-900
      motion-safe:animate-content-in
    ">
      <Header account={account} />
      <Table.ScrollArea className="px-7.5">
        <Table.Root>
          <Table.Body>
            {tokens.map((token, i) => {
              const rowBorderColor =
                i === tokens.length - 1 ? "transparent" : "var(--color-gray-700)";
              return (
                <Table.Row key={fullId(token)} data-testid="token-tile">
                  <Table.Cell
                    className="px-0 inline-[20%] min-inline-60"
                    style={{ borderColor: rowBorderColor }}
                  >
                    <div className="flex items-center">
                      <TokenIcon className="inline-block inline-9.5" contract={token.contract} />
                      <h2 className="ms-4 inline-block text-sm font-semibold">
                        <TokenNameWithIcon token={token} />
                      </h2>
                    </div>
                  </Table.Cell>
                  <Table.Cell
                    className="px-0 inline-[20%] min-inline-50"
                    style={{ borderColor: rowBorderColor }}
                  >
                    <AddressPill address={parseContractPkh(token.contract)} />
                  </Table.Cell>
                  <Table.Cell
                    className="px-0 inline-[15%] min-inline-40"
                    style={{ borderColor: rowBorderColor }}
                  >
                    <h2 className="text-sm font-semibold">
                      {tokenPrettyAmount(token.balance, token, {
                        showSymbol: false,
                      })}
                    </h2>
                  </Table.Cell>
                  <Table.Cell className="px-0 text-end" style={{ borderColor: rowBorderColor }}>
                    <SendButton
                      onClick={() => openWith(<SendTokenFormPage sender={account} token={token} />)}
                    />
                  </Table.Cell>
                </Table.Row>
              );
            })}
          </Table.Body>
        </Table.Root>
      </Table.ScrollArea>
    </Card.Root>
  );
};
