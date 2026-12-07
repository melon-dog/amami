import { parseTorusRedirectParams } from ".";

const authDeeplink =
  "amami://auth/channel=redirect_channel_test&instanceId=test&verifier=amami-email&typeOfLogin=jwt&redirectToOpener=true&access_token=fake-access-token&scope=openid%2520profile%2520email&expires_in=7200&token_type=Bearer&state=test-state&id_token=fake-id-token&full_params=true";

test("parseTorusRedirectParams", () => {
  expect(parseTorusRedirectParams(authDeeplink)).toEqual({
    channel: "redirect_channel_test",
    data: {
      hashParams: {
        access_token: "fake-access-token",
        authuser: null,
        expires_in: "7200",
        hd: null,
        id_token: "fake-id-token",
        prompt: null,
        scope: "openid%20profile%20email",
        state: "test-state",
        token_type: "Bearer",
      },
      instanceParams: {
        instanceId: "test",
        redirectToOpener: "true",
        typeOfLogin: "jwt",
        verifier: "amami-email",
      },
    },
    error: null,
  });
});
