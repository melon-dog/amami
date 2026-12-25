import { type Network, getNetworkChainId } from "@amami/tezos";
import { CustomError } from "@amami/utils";

/** Rejects a request addressed to a network other than the selected one. */
export const assertRequestNetwork = (expected: string, actual: string, subject: string) => {
  if (expected.toLowerCase() !== actual.toLowerCase()) {
    throw new CustomError(
      `This ${subject} is for ${expected}. Switch to that network first.`
    );
  }
};

/** Verifies the selected network still reports the chain ID the request expects. */
export const assertRequestChainId = async ({
  expectedChainId,
  mismatchMessage,
  missingChainIdMessage,
  network,
}: {
  expectedChainId?: string;
  mismatchMessage: string;
  missingChainIdMessage?: string;
  network: Network;
}) => {
  if (!expectedChainId) {
    throw new CustomError(
      missingChainIdMessage ?? "The request is missing the network chain ID."
    );
  }

  const currentChainId = await getNetworkChainId(network).catch(() => {
    throw new CustomError("Could not verify the network chain ID");
  });

  if (currentChainId !== expectedChainId) {
    throw new CustomError(mismatchMessage);
  }
};

/** Rejects an expired request using the shared expiry wording. */
export const assertRequestNotExpired = (
  expiresAt: number | undefined,
  message = "This signing request has expired"
) => {
  if (expiresAt !== undefined && Date.now() > expiresAt) {
    throw new CustomError(message);
  }
};
