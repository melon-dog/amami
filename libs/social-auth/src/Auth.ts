import { PrefixV2, b58Encode } from "@taquito/utils";
import { CustomAuth, type TorusLoginResponse } from "@toruslabs/customauth";

import { type IDP } from "./types";

const WEB3_AUTH_CLIENT_ID =
  "BBQoFIabI50S1-0QsGHGTM4qID_FDjja0ZxIxKPyFqc0El--M-EG0c2giaBYVTVVE6RC9WCUzCJyW24aJrR_Lzc";

/**
 * Abstract class that's responsible for the social auth process
 *
 * the details are defined in the subclasses.
 */
export abstract class Auth {
  abstract idpName: IDP;
  abstract clientId: string;

  /* istanbul ignore next */
  protected async getTorusClient(): Promise<CustomAuth> {
    const torus = new CustomAuth({
      web3AuthClientId: WEB3_AUTH_CLIENT_ID,
      baseUrl: "https://auth.amami.jtez.xyz/",
      redirectPathName: "redirect.html",
      // Hack to enable reusing of the single redirect.html across different surfaces (e.g., desktop, mobile, embed).
      // The 'redirectToOpener' is originally designed to accept a boolean value to control redirect behavior.
      redirectToOpener: window.location.origin as any as boolean,
      uxMode: "popup",
      network: "mainnet",
    });

    await torus.init({ skipSw: true });

    return torus;
  }

  abstract login(): Promise<TorusLoginResponse | null>;

  async getCredentials(): Promise<{
    secretKey: string;
    id: string;
    name?: string;
    email?: string;
    imageUrl?: string;
  }> {
    const loginResult = await this.login();
    if (!loginResult) {
      throw new Error("Social login failed");
    }

    const privateKey = loginResult.finalKeyData.privKey || loginResult.oAuthKeyData.privKey;
    if (!privateKey) {
      throw new Error("Social login did not return a private key");
    }
    const secretKey = b58Encode(privateKey, PrefixV2.Secp256k1SecretKey);

    const userInfo = Array.isArray(loginResult.userInfo)
      ? loginResult.userInfo[0]
      : loginResult.userInfo;
    if (!userInfo) {
      throw new Error("Social login did not return user info");
    }

    return {
      secretKey,
      id: userInfo.userId || userInfo.name,
      name: userInfo.name,
      email: userInfo.email,
      imageUrl: userInfo.profileImage,
    };
  }
}
