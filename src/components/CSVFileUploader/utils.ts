import { type Operation, getRealAmount } from "@amami/core";
import { type TokenLookup } from "@amami/state";
import {
  type Address,
  isValidContractPkh,
  isValidTransferRecipientPkh,
  parseContractPkh,
  parsePkh,
  tezToMutez,
} from "@amami/tezos";
import { CustomError } from "@amami/utils";

import { validateNonNegativeNumber } from "../../utils/helpers";

export const parseOperation = (
  sender: Address,
  row: string[],
  getToken: TokenLookup
): Operation => {
  const cells = row.map(cell => cell.trim());
  const len = cells.length;
  if (len < 2 || 4 < len) {
    throw new CustomError("Invalid csv format");
  }

  const [recipientPkh, prettyAmount, contractPkh, rawTokenId] = cells;
  if (!isValidTransferRecipientPkh(recipientPkh)) {
    throw new CustomError("Invalid csv value: recipient");
  }
  const recipient = parsePkh(recipientPkh);

  const amount = validateNonNegativeNumber(prettyAmount);
  if (amount === null) {
    throw new CustomError("Invalid csv value: amount");
  }

  if (len === 2) {
    return {
      type: "tez",
      recipient,
      amount: tezToMutez(amount).toFixed(),
    };
  }

  if (!contractPkh || !isValidContractPkh(contractPkh)) {
    throw new CustomError("Invalid csv value: contract address");
  }

  const rawTokenIdValue = rawTokenId || "0";
  if (!/^\d+$/.test(rawTokenIdValue)) {
    throw new CustomError("Invalid csv value: tokenId");
  }
  const tokenId = rawTokenIdValue.replace(/^0+(?=\d)/, "");
  const contract = parseContractPkh(contractPkh);

  const token = getToken(contractPkh, tokenId);
  if (!token) {
    throw new CustomError(`Unknown token ${contractPkh} ${tokenId}`);
  }
  const realAmount = getRealAmount(token, amount);

  if (token.type === "fa1.2") {
    return {
      type: "fa1.2",
      sender,
      amount: realAmount,
      recipient,
      contract,
      tokenId: "0",
    };
  }

  return {
    type: "fa2",
    sender,
    recipient,
    contract,
    tokenId,
    amount: realAmount,
  };
};
