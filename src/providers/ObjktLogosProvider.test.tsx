import {
  mockImplicitContact,
  mockLedgerAccount,
  mockMnemonicAccount,
  mockSecretKeyAccount,
  mockSocialAccount,
} from "@amami/core";
import { type AmamiStore, addTestAccount, contactsActions, makeStore } from "@amami/state";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

import { ObjktLogosProvider, useObjktLogo } from "./ObjktLogosProvider";
import { readCachedLogo, writeCachedLogo } from "../utils/objkt";
import { render, screen, waitFor } from "../mocks/testUtils";

let store: AmamiStore;
let queryClient: QueryClient;

beforeEach(() => {
  store = makeStore();
  queryClient = new QueryClient();
  vi.mocked(fetch).mockReset();
  localStorage.clear();
});

const Probe = ({ pkh }: { pkh: string }) => {
  const logo = useObjktLogo(pkh);
  return <span data-testid={`logo-${pkh}`}>{logo ?? "none"}</span>;
};

const renderProvider = (pkhs: string[]) =>
  render(
    <QueryClientProvider client={queryClient}>
      <ObjktLogosProvider>
        {pkhs.map(pkh => (
          <Probe key={pkh} pkh={pkh} />
        ))}
      </ObjktLogosProvider>
    </QueryClientProvider>,
    { store }
  );

const mockHolders = (holders: { address: string; logo: string | null }[]) => {
  vi.mocked(fetch).mockResolvedValue({
    ok: true,
    json: async () => ({ data: { holder: holders } }),
  } as unknown as Response);
};

const readRequestBody = () => {
  const [, init] = vi.mocked(fetch).mock.calls[0];
  return JSON.parse(String(init?.body)) as { variables: { addresses: string[] } };
};

describe("<ObjktLogosProvider />", () => {
  it("fetches the logos of software accounts in a single batch", async () => {
    const first = mockMnemonicAccount(0);
    const second = mockSecretKeyAccount(1);
    addTestAccount(store, first);
    addTestAccount(store, second);
    mockHolders([
      { address: first.address.pkh, logo: "https://cdn.example/first.png" },
      { address: second.address.pkh, logo: "https://cdn.example/second.png" },
    ]);

    renderProvider([first.address.pkh, second.address.pkh]);

    await waitFor(() => {
      expect(screen.getByTestId(`logo-${first.address.pkh}`)).toHaveTextContent(
        "https://cdn.example/first.png"
      );
      expect(screen.getByTestId(`logo-${second.address.pkh}`)).toHaveTextContent(
        "https://cdn.example/second.png"
      );
    });

    expect(fetch).toHaveBeenCalledTimes(1);
    expect(readRequestBody().variables.addresses).toEqual(
      [first.address.pkh, second.address.pkh].sort()
    );
  });

  it("fetches the logos of contacts", async () => {
    const contact = mockImplicitContact(0);
    store.dispatch(contactsActions.upsert(contact));
    mockHolders([{ address: contact.pkh, logo: "https://cdn.example/contact.png" }]);

    renderProvider([contact.pkh]);

    await waitFor(() => {
      expect(screen.getByTestId(`logo-${contact.pkh}`)).toHaveTextContent(
        "https://cdn.example/contact.png"
      );
    });

    expect(fetch).toHaveBeenCalledTimes(1);
    expect(readRequestBody().variables.addresses).toEqual([contact.pkh]);
  });

  it("uses a cached logo without fetching", () => {
    const account = mockMnemonicAccount(0);
    addTestAccount(store, account);
    const logo = "https://cdn.example/cached.png";
    writeCachedLogo(account.address.pkh, logo);

    renderProvider([account.address.pkh]);

    expect(screen.getByTestId(`logo-${account.address.pkh}`)).toHaveTextContent(logo);
    expect(fetch).not.toHaveBeenCalled();
  });

  it("only requests accounts without a cached logo", async () => {
    const cached = mockMnemonicAccount(0);
    const uncached = mockMnemonicAccount(1);
    addTestAccount(store, cached);
    addTestAccount(store, uncached);
    const cachedLogo = "https://cdn.example/cached.png";
    const freshLogo = "https://cdn.example/fresh.png";
    writeCachedLogo(cached.address.pkh, cachedLogo);
    mockHolders([{ address: uncached.address.pkh, logo: freshLogo }]);

    renderProvider([cached.address.pkh, uncached.address.pkh]);

    await waitFor(() => {
      expect(screen.getByTestId(`logo-${uncached.address.pkh}`)).toHaveTextContent(freshLogo);
    });

    expect(screen.getByTestId(`logo-${cached.address.pkh}`)).toHaveTextContent(cachedLogo);
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(readRequestBody().variables.addresses).toEqual([uncached.address.pkh]);
  });

  it("resolves ipfs logos and caches the raw value", async () => {
    const account = mockMnemonicAccount(0);
    addTestAccount(store, account);
    const rawLogo = "ipfs://QmLogo";
    mockHolders([{ address: account.address.pkh, logo: rawLogo }]);

    renderProvider([account.address.pkh]);

    await waitFor(() => {
      expect(screen.getByTestId(`logo-${account.address.pkh}`)).toHaveTextContent(
        "https://ipfs.fileship.xyz/QmLogo"
      );
    });

    expect(readCachedLogo(account.address.pkh)).toBe(rawLogo);
  });

  it("keeps the automatic avatar when objkt fails", async () => {
    const account = mockMnemonicAccount(0);
    addTestAccount(store, account);
    vi.mocked(fetch).mockRejectedValue(new Error("offline"));

    renderProvider([account.address.pkh]);

    await waitFor(() => {
      expect(fetch).toHaveBeenCalledTimes(1);
    });

    expect(screen.getByTestId(`logo-${account.address.pkh}`)).toHaveTextContent("none");
    expect(readCachedLogo(account.address.pkh)).toBeUndefined();
  });

  it("does not cache accounts without a logo", async () => {
    const account = mockMnemonicAccount(0);
    addTestAccount(store, account);
    mockHolders([{ address: account.address.pkh, logo: null }]);

    renderProvider([account.address.pkh]);

    await waitFor(() => {
      expect(fetch).toHaveBeenCalledTimes(1);
    });

    expect(screen.getByTestId(`logo-${account.address.pkh}`)).toHaveTextContent("none");
    expect(readCachedLogo(account.address.pkh)).toBeUndefined();
  });

  it("ignores social accounts", async () => {
    const software = mockMnemonicAccount(0);
    const social = mockSocialAccount(1, "social", "google");
    addTestAccount(store, software);
    addTestAccount(store, social);
    mockHolders([{ address: software.address.pkh, logo: "https://cdn.example/software.png" }]);

    renderProvider([software.address.pkh]);

    await waitFor(() => {
      expect(screen.getByTestId(`logo-${software.address.pkh}`)).toHaveTextContent(
        "https://cdn.example/software.png"
      );
    });

    expect(fetch).toHaveBeenCalledTimes(1);
    expect(readRequestBody().variables.addresses).toEqual([software.address.pkh]);
  });

  it("does not fetch when there are no software accounts", () => {
    const social = mockSocialAccount(0, "social", "google");
    addTestAccount(store, social);

    renderProvider([]);

    expect(fetch).not.toHaveBeenCalled();
  });

  it("ignores ledger accounts", () => {
    const ledger = mockLedgerAccount(0);
    addTestAccount(store, ledger);

    renderProvider([]);

    expect(fetch).not.toHaveBeenCalled();
  });
});
