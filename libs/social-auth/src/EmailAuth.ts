/* istanbul ignore file */
import { Auth } from "./Auth";
import { JWT_AUTH_DOMAIN } from "./constants";
import type { IDP } from "./types";

export class EmailAuth extends Auth {
  clientId = "LTg6fVsacafGmhv14TZlrWF1EavwQoDZ";
  idpName: IDP = "email";

  override async login() {
    const client = await this.getTorusClient();

    return client.triggerLogin({
      authConnection: "email_passwordless",
      authConnectionId: "web-kukai-email",
      clientId: this.clientId,
      jwtParams: {
        connection: "",
        verifierIdField: "name",
        domain: JWT_AUTH_DOMAIN,
      },
    });
  }
}
