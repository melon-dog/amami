import { type Keyring } from "@amami/pq-crypto";
import { type Signer, type TezosToolkit } from "@taquito/taquito";
import { CustomError } from "@amami/utils";

import {
  type ViennaKeyScheme,
  bytesToHex,
  encodeSignatureRaw,
  hexToBytes,
} from "./codec";
import {
  type SecretKeyInput,
  encodePlainOperationSignature,
  signViennaBytes,
} from "./signing";

export type StatefulSignerConfig = {
  accountPkh: string;
  accountPublicKey: string;
  keyring: Keyring;
  keyName: string;
  scheme: ViennaKeyScheme;
  keyPublicKey: string;
};

export type ViennaSigningContext = StatefulSignerConfig & {
  secretKey: SecretKeyInput;
};

const contexts = new WeakMap<object, ViennaSigningContext>();

export const attachViennaSigningContext = (
  toolkit: TezosToolkit,
  context: ViennaSigningContext
) => {
  contexts.set(toolkit, context);
};

export const getViennaSigningContext = (
  toolkit: TezosToolkit
): ViennaSigningContext | undefined => contexts.get(toolkit);

/**
 * Taquito signer used by stateful accounts. It signs arbitrary payloads and
 * operations with the selected keyring key; Vienna manager operations are
 * wrapped in a `For_auth` envelope by the custom execution path instead.
 */
export class ViennaSigner implements Signer {
  constructor(
    private readonly config: {
      accountPkh: string;
      publicKey: string;
      scheme: ViennaKeyScheme;
      secretKey: SecretKeyInput;
    }
  ) {}

  publicKey(): Promise<string> {
    return Promise.resolve(this.config.publicKey);
  }

  publicKeyHash(): Promise<string> {
    return Promise.resolve(this.config.accountPkh);
  }

  secretKey(): Promise<string | undefined> {
    return Promise.resolve(
      typeof this.config.secretKey === "string"
        ? this.config.secretKey
        : undefined
    );
  }

  async sign(message: string, watermark?: Uint8Array) {
    const messageBytes = hexToBytes(message);
    const signature = await signViennaBytes(
      this.config.scheme,
      this.config.secretKey,
      messageBytes,
      { watermark }
    );
    const prefixSig = encodeSignatureRaw(this.config.scheme, signature);
    return {
      bytes: bytesToHex(messageBytes),
      sig: prefixSig,
      prefixSig,
      sbytes: `${bytesToHex(messageBytes)}${bytesToHex(
        encodePlainOperationSignature(this.config.scheme, signature)
      )}`,
    };
  }

  provePossession(): Promise<never> {
    return Promise.reject(
      new CustomError("Proof of possession is not available for named keys")
    );
  }
}
