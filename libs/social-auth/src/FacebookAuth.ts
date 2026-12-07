/* istanbul ignore file */
import { Auth } from "./Auth";
import type { IDP } from "./types";

export class FacebookAuth extends Auth {
  idpName: IDP = "facebook";
  clientId = "523634882377310";

  override async login() {
    const client = await this.getTorusClient();

    return client.triggerLogin({
      authConnection: "facebook",
      authConnectionId: "tezos-facebook",
      clientId: this.clientId,
      jwtParams: {
        scope: "public_profile email",
      },
    });
  }
}
