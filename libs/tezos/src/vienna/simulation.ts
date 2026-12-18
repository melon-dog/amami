import { type Keyring } from "@amami/pq-crypto";
import { type TezosToolkit } from "@taquito/taquito";

import { type ViennaKeyScheme } from "./codec";
import { dummyForAuthSignatureJson } from "./forAuth";
import { keyringAuthenticatorHash } from "./keyring";

export type StatefulSimulationConfig = {
  accountPkh: string;
  keyring: Keyring;
  keyName: string;
  scheme: ViennaKeyScheme;
};

type SimulateOperation = (
  param: { operation?: { contents?: Array<{ source?: string }> } },
  options?: unknown
) => Promise<unknown>;

/**
 * Makes Taquito's simulation/estimation RPC send a dummy named-key signature
 * for stateful accounts. Vienna simulation does not verify the signature but
 * requires the authenticator hash and key name for operations of stateful
 * accounts, including upgraded `tz1`–`tz4` accounts whose default key rotated.
 */
export const attachStatefulSimulation = (
  toolkit: Pick<TezosToolkit, "rpc">,
  config: StatefulSimulationConfig
) => {
  const rpc = toolkit.rpc as unknown as {
    simulateOperation?: SimulateOperation;
  };
  const original = rpc.simulateOperation?.bind(rpc);
  if (!original) {
    return;
  }
  const signature = dummyForAuthSignatureJson({
    scheme: config.scheme,
    authenticatorHash: keyringAuthenticatorHash(
      config.keyring.keys.map(({ name, publicKey }) => ({ name, publicKey }))
    ),
    keyName: config.keyName,
  });
  rpc.simulateOperation = (param, options) => {
    const operation = param.operation;
    const contents = operation?.contents;
    if (
      !operation ||
      !Array.isArray(contents) ||
      !contents.some(content => content.source === config.accountPkh)
    ) {
      return original(param, options);
    }
    return original(
      {
        ...param,
        operation: {
          ...operation,
          // The RPC JSON type declares a plain string, but Vienna accepts the
          // named-key signature object here.
          signature,
        },
      } as typeof param,
      options
    );
  };
};
