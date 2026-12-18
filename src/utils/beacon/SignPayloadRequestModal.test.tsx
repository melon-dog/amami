import {
  BeaconMessageType,
  type SignPayloadRequestOutput,
  SigningType,
} from "@tezos-x/octez.connect-wallet";
import { stringToBytes } from "@taquito/utils";
import {
  type MnemonicAccount,
  mockMnemonicAccount,
} from "@amami/core";
import { type AmamiStore, WalletClient, accountsActions, makeStore } from "@amami/state";
import { encryptedMnemonic1, mnemonic1 } from "@amami/test-utils";
import { derivePublicKeyPair, getDefaultDerivationPath, parseImplicitPkh } from "@amami/tezos";

import { SignPayloadRequestModal } from "./SignPayloadRequestModal";
import { act, fireEvent, render, screen, userEvent, waitFor } from "../../mocks/testUtils";

const payload =
  "05010000004254657a6f73205369676e6564204d6573736167653a206d79646170702e636f6d20323032312d30312d31345431353a31363a30345a2048656c6c6f20776f726c6421";
const decodedPayload = "Tezos Signed Message: mydapp.com 2021-01-14T15:16:04Z Hello world!";

const makeRequest = (sourceAddress: string): SignPayloadRequestOutput => ({
  payload,
  senderId: "mockSenderId",
  type: BeaconMessageType.SignPayloadRequest,
  version: "2",
  sourceAddress,
  signingType: SigningType.RAW,
  id: "mockMessageId",
  appMetadata: { name: "mockDappName", senderId: "mockSenderId" },
});

let account: MnemonicAccount;
let request: SignPayloadRequestOutput;
let store: AmamiStore;

beforeEach(async () => {
  const { pkh, pk } = await derivePublicKeyPair(
    mnemonic1,
    getDefaultDerivationPath(1),
    "ed25519"
  );
  account = {
    ...mockMnemonicAccount(1),
    address: parseImplicitPkh(pkh),
    pk,
  };
  request = makeRequest(pkh);

  store = makeStore();
  store.dispatch(
    accountsActions.addMnemonicAccounts({
      seedFingerprint: account.seedFingerPrint,
      accounts: [account],
      encryptedMnemonic: encryptedMnemonic1,
    })
  );
});

describe("<SignPayloadRequestModal />", () => {
  it("renders the dapp name", async () => {
    render(<SignPayloadRequestModal request={request} signer={account} />, { store });

    expect(screen.getByRole("heading", { name: "Signature request" })).toBeVisible();
    expect(screen.getByRole("heading", { name: "mockDappName" })).toBeVisible();
  });

  it("renders the payload to sign", async () => {
    render(<SignPayloadRequestModal request={request} signer={account} />, { store });

    await waitFor(() => expect(screen.getByText(new RegExp(decodedPayload))).toBeVisible());
  });

  it("lets the user switch between the decoded message and raw payload", async () => {
    const user = userEvent.setup();
    render(<SignPayloadRequestModal request={request} signer={account} />, { store });

    await act(() => user.click(screen.getByRole("switch", { name: "Show raw payload" })));

    expect(screen.getByText(request.payload)).toBeVisible();
  });

  it("highlights a JSON payload", async () => {
    const jsonRequest = {
      ...request,
      payload: stringToBytes(JSON.stringify({ name: "Tezzardz", count: 2 })),
    };

    render(<SignPayloadRequestModal request={jsonRequest} signer={account} />, { store });

    await waitFor(() => expect(screen.getByText('"name"')).toBeVisible());
    expect(screen.getByText('"name"')).toHaveClass("text-gray-300");
    expect(screen.getByText("2")).toHaveClass("text-orange-light");
  });

  it("doesn't allow signing a payload that failed to decode", async () => {
    const invalidRequest = {
      ...request,
      payload: "0301ZZZZ",
      signingType: SigningType.OPERATION,
    };

    render(<SignPayloadRequestModal request={invalidRequest} signer={account} />, { store });

    await waitFor(() =>
      expect(screen.getByText(/Signing is disabled/)).toBeVisible()
    );
    expect(screen.getByRole("button", { name: "Sign" })).toBeDisabled();
  });

  it("sends the signed payload back to the DApp", async () => {
    const user = userEvent.setup();
    vi.spyOn(WalletClient, "respond").mockResolvedValue(undefined);
    render(<SignPayloadRequestModal request={request} signer={account} />, { store });

    const password = screen.getByLabelText("Password");
    fireEvent.change(password, { target: { value: "123123123" } });
    fireEvent.blur(password);
    await waitFor(() => expect(screen.getByRole("button", { name: "Sign" })).toBeEnabled(), {
      timeout: 3000,
    });

    await act(() => user.click(screen.getByRole("button", { name: "Sign" })));

    await waitFor(() =>
      expect(WalletClient.respond).toHaveBeenCalledWith({
        id: "mockMessageId",
        signingType: "raw",
        type: "sign_payload_response",
        signature:
          "edsigtqC1pJWaJ7rGm75PZAWyX75hH2BiKCb1EM3MotDSjEqHEA2tVZ1FPd8k4SwRMR74ytDVcCXrZqKJ9LtsDoduCJLMAeBq88",
      })
    );
  });

  it("refuses a raw payload that starts like an operation", async () => {
    render(
      <SignPayloadRequestModal
        request={{ ...request, payload: "03abcd" }}
        signer={account}
      />,
      { store }
    );

    expect(await screen.findByText(/starting with "03"/)).toBeVisible();
    expect(screen.getByText(/Signing is disabled/)).toBeVisible();
    expect(screen.getByRole("button", { name: "Sign" })).toBeDisabled();
  });

  it("warns about consensus watermarks but keeps signing available", async () => {
    const user = userEvent.setup();
    render(
      <SignPayloadRequestModal
        request={{ ...request, payload: "1168656c6c6f" }}
        signer={account}
      />,
      { store }
    );

    expect(await screen.findByTestId("beacon-payload-warning")).toHaveTextContent(
      'watermark byte "11"'
    );
    const password = screen.getByLabelText("Password");
    fireEvent.change(password, { target: { value: "123123123" } });
    fireEvent.blur(password);
    await waitFor(
      () => expect(screen.getByRole("button", { name: "Sign" })).toBeEnabled(),
      { timeout: 3000 }
    );
    await act(() => user.tab());
  });
});
