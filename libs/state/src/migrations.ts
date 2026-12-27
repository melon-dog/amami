import { getNetworksForContracts } from "@amami/multisig";
import { SHADOWNET, isValidContractPkh, isValidImplicitPkh } from "@amami/tezos";
import { produce } from "immer";
import { fromPairs, identity } from "@amami/utils";

export const VERSION = 31;

export const mainStoreMigrations = {
  0: (state: any) =>
    produce(state, (draft: any) => {
      draft.multisigs ??= {};
      draft.multisigs.labelsMap = {};
    }),
  1: identity,
  2: identity,
  3: (state: any) =>
    produce(state, (draft: any) => {
      if (!draft.networks) {
        return;
      }
      if (draft.networks.current.name === "ghostnet") {
        draft.networks.current.buyTezUrl = "https://faucet.ghostnet.teztnets.com/";
      }
      for (const network of draft.networks.available) {
        if (network.name === "ghostnet") {
          network.buyTezUrl = "https://faucet.ghostnet.teztnets.com/";
          break;
        }
      }
    }),
  4: identity,
  5: (state: any) =>
    produce(state, (draft: any) => {
      // `assets` may be missing in pruned backups.
      delete draft.assets?.transfers?.["tez"];
    }),
  6: async (state: any) => {
    // `contacts` and `networks` may be missing in sparse/pruned backups.
    const contacts = state.contacts ?? {};
    const implicitAccounts = Object.values(contacts)
      .filter((contact: any) => isValidImplicitPkh(contact.pkh))
      .map((contact: any) => [contact.pkh, { ...contact, network: undefined }]);

    const contractPkhs = Object.values(contacts)
      .filter((contact: any) => isValidContractPkh(contact.pkh))
      .map((contact: any) => contact.pkh);

    const contractsWithNetworks = await getNetworksForContracts(
      state.networks?.available ?? [],
      contractPkhs
    );
    const contractAccounts = [...contractsWithNetworks.entries()].map(([pkh, network]) => [
      pkh,
      { ...contacts[pkh], network },
    ]);

    return produce(state, (draft: any) => {
      draft.contacts = fromPairs([...implicitAccounts, ...contractAccounts]);
    });
  },
  7: (state: any) =>
    produce(state, (draft: any) => {
      // `assets` may be missing in pruned backups.
      if (!draft.assets) {
        return;
      }

      draft.assets.accountStates = {};
      draft.assets.block = { level: draft.assets.blockLevel };
      delete draft.assets["blockLevel"];
      delete draft.assets["balances"];
      delete draft.assets["delegationLevels"];
    }),
  8: identity,
  9: (state: any) =>
    produce(state, (draft: any) => {
      if (!draft.networks) {
        return;
      }
      if (draft.networks.current.name === "mainnet") {
        draft.networks.current.rpcUrl = "https://mainnet.tezos.ecadinfra.com";
      } else if (draft.networks.current.name === "ghostnet") {
        draft.networks.current.rpcUrl = "https://ghostnet.tezos.ecadinfra.com";
      }
      for (const network of draft.networks.available) {
        if (network.name === "mainnet") {
          network.rpcUrl = "https://mainnet.tezos.ecadinfra.com";
        } else if (network.name === "ghostnet") {
          network.rpcUrl = "https://ghostnet.tezos.ecadinfra.com";
        }
      }
    }),
  10: identity,
  // ghostnet and the ecadinfra RPCs were shut down in May 2026 — move users to
  // shadownet and the tzbeta mainnet RPC
  11: (state: any) =>
    produce(state, (draft: any) => {
      if (!draft.networks) {
        return;
      }
      const fixMainnetRpc = (network: any) => {
        if (network.name === "mainnet" && network.rpcUrl?.includes("ecadinfra")) {
          network.rpcUrl = "https://rpc.tzbeta.net";
        }
      };

      const hasShadownet = draft.networks.available.some((n: any) => n.name === "shadownet");
      draft.networks.available = draft.networks.available.flatMap((network: any) => {
        if (network.name === "ghostnet") {
          return hasShadownet ? [] : [SHADOWNET];
        }
        fixMainnetRpc(network);
        return [network];
      });

      if (draft.networks.current.name === "ghostnet") {
        draft.networks.current = SHADOWNET;
      } else {
        fixMainnetRpc(draft.networks.current);
      }
    }),
  12: identity,
  13: identity,
  14: identity,
  15: identity,
  16: identity,
  17: (state: any) =>
    produce(state, (draft: any) => {
      draft.beacon ??= {};

      Object.values(draft.beacon).forEach((connection: any) => {
        connection.scopes = [];
        connection.networkName = connection.networkType;
      });
    }),
  18: (state: any) =>
    produce(state, (draft: any) => {
      draft.settings ??= {};
      draft.settings.showDollarAmounts = true;
    }),
  // EncryptedData gained optional `kdf`/`cipher` fields. Old blobs stay valid
  // without them, so no data transformation is needed.
  19: identity,
  // Contacts are global now: drop the per-network scope saved for KT1 contacts.
  20: (state: any) =>
    produce(state, (draft: any) => {
      if (!draft.contacts) {
        return;
      }

      Object.keys(draft.contacts).forEach(pkh => {
        const contact = draft.contacts[pkh];
        draft.contacts[pkh] = { name: contact.name, pkh: contact.pkh ?? pkh };
      });
    }),
  // Native multisigs store their local signing requests separately from the
  // contract pending operations fetched from the indexer.
  21: (state: any) =>
    produce(state, (draft: any) => {
      draft.multisigs ??= {};
      draft.multisigs.pendingProposals ??= {};
    }),
  // Native multisig wizards persist their progress and pending request stage.
  // Legacy accounts keep deriving their setup status from `proof`, and legacy
  // proposals resume at the signature collection step.
  22: (state: any) =>
    produce(state, (draft: any) => {
      draft.multisigs ??= {};
      draft.multisigs.pendingProposals ??= {};

      Object.values(draft.multisigs.pendingProposals).forEach((proposals: any) => {
        if (!Array.isArray(proposals)) {
          return;
        }
        proposals.forEach((proposal: any) => {
          if (proposal && proposal.wizardStage === undefined) {
            proposal.wizardStage = "collect-signatures";
          }
        });
      });
    }),
  // Legacy native signing requests without chain ID or expiry cannot build a
  // signable packet, and their signature shares predate `requestId`.
  23: (state: any) =>
    produce(state, (draft: any) => {
      draft.multisigs ??= {};
      draft.multisigs.pendingProposals ??= {};

      Object.entries(draft.multisigs.pendingProposals).forEach(
        ([address, proposals]: [string, any]) => {
          if (!Array.isArray(proposals)) {
            return;
          }
          const validProposals = proposals.filter(
            (proposal: any) =>
              proposal &&
              typeof proposal.chainId === "string" &&
              !!proposal.chainId.trim() &&
              typeof proposal.expiresAt === "number" &&
              Number.isFinite(proposal.expiresAt)
          );
          validProposals.forEach((proposal: any) => {
            if (!Array.isArray(proposal.signatureShares)) {
              return;
            }
            proposal.signatureShares = proposal.signatureShares.map((share: any) => {
              if (
                share &&
                typeof share === "object" &&
                share.requestId === undefined
              ) {
                return { ...share, requestId: proposal.id };
              }
              return share;
            });
          });
          if (validProposals.length > 0) {
            draft.multisigs.pendingProposals[address] = validProposals;
          } else {
            delete draft.multisigs.pendingProposals[address];
          }
        }
      );
    }),
  // Vienna stateful-account support: keyring material is stored per account
  // and key name, encrypted like the other wallet secrets.
  24: identity,
  // Keyrings are now scoped per network. Structural changes live in the
  // accounts store migration.
  25: identity,
  // Accounts migration 26 only refreshes the keyring verification metadata.
  26: identity,
  // Themes are a display preference; existing wallets start on the classic one.
  27: (state: any) =>
    produce(state, (draft: any) => {
      draft.settings ??= {};
      draft.settings.theme ??= "classic";
    }),
  // Post-quantum key derivation indices (SLIP-28 accounts and key high-water marks).
  28: (state: any) =>
    produce(state, (draft: any) => {
      draft.settings ??= {};
      draft.settings.pqKeyIndices ??= {};
      draft.settings.slip28AccountIndices ??= {};
    }),
  // Cache of the public keys derived from each seed.
  29: (state: any) =>
    produce(state, (draft: any) => {
      draft.settings ??= {};
      draft.settings.pqDerivedKeys ??= {};
    }),
  // Pending `tza` accounts live in the accounts store.
  30: identity,
  // WalletConnect is no longer part of the app; drop the leftover UI slice.
  31: (state: any) =>
    produce(state, (draft: any) => {
      delete draft.walletconnect;
    }),
} as any;

export const accountsMigrations = {
  0: identity,
  1: identity,
  2: (state: any) =>
    produce(state, (draft: any) => {
      draft.items.forEach((account: any) => {
        if (account.type === "secret_key") {
          account.curve = "ed25519";
        }
      });
    }),
  3: identity,
  4: (state: any) =>
    produce(state, (draft: any) => {
      draft.items.forEach((account: any) => {
        if (account.type === "ledger" && !account.derivationPathTemplate) {
          account.derivationPathTemplate = undefined;

          if (account.derivationPath === "44'/1729'/0'/0'") {
            account.derivationPathTemplate = "44'/1729'/?'/0'";
          } else if (account.derivationPath === "44'/1729'/0'/0'/0'") {
            account.derivationPathTemplate = "44'/1729'/?'/0'/0'";
          }
        }
      });
    }),
  5: identity,
  6: identity,
  7: identity,
  8: (state: any) =>
    produce(state, (draft: any) => {
      draft.items.forEach((account: any) => {
        if (account.type === "mnemonic") {
          account.isVerified = true;
        }
      });
    }),
  9: identity,
  10: identity,
  11: identity,
  12: identity,
  13: (state: any) =>
    produce(state, (draft: any) => {
      draft.hiddenAccounts = draft.hiddenAccounts ?? [];
    }),
  14: identity,
  15: identity,
  16: (state: any) =>
    produce(state, (draft: any) => {
      delete draft.defaultAccount;
    }),
  17: identity,
  18: identity,
  // EncryptedData gained optional `kdf`/`cipher` fields; legacy blobs default
  // to PBKDF2-SHA256/SHA-512 parameters, so no transformation is needed.
  19: identity,
  20: identity,
  21: identity,
  22: identity,
  23: identity,
  24: (state: any) =>
    produce(state, (draft: any) => {
      draft.keyringSecretKeys ??= {};
    }),
  // Keyrings are per network/chain state. Drop the legacy global keyring
  // metadata, encrypted keyring secrets and the old storage shape.
  25: (state: any) =>
    produce(state, (draft: any) => {
      if (Array.isArray(draft.items)) {
        for (const account of draft.items) {
          if (account && typeof account === "object") {
            delete account.keyring;
            delete account.keyringSalt;
          }
        }
      }
      draft.keyrings = {};
      draft.keyringSecretKeys = {};
      draft.pendingKeyringSecrets = {};
      draft.tzaDrafts = {};
    }),
  // Keyrings are now a cache verified by RPC metadata. Keep the cached public
  // keyrings but mark them unverified and drop the post-init salt.
  26: (state: any) =>
    produce(state, (draft: any) => {
      draft.pendingKeyringSecrets ??= {};
      if (!draft.keyrings || typeof draft.keyrings !== "object") {
        return;
      }
      for (const networkKeyrings of Object.values(draft.keyrings) as any[]) {
        if (!networkKeyrings || typeof networkKeyrings !== "object") {
          continue;
        }
        for (const entry of Object.values(networkKeyrings) as any[]) {
          if (!entry || typeof entry !== "object") {
            continue;
          }
          delete entry.authenticatorHash;
          delete entry.syncedAt;
          delete entry.chainId;
          delete entry.keyringSalt;
        }
      }
    }),
  // Version 27 only adds a display preference to the main store.
  27: identity,
  28: identity,
  29: identity,
  // Pending `tza` accounts are now seed-derived. Discard the previous
  // randomly-keyed drafts and pending entries; that flow was never released.
  30: (state: any) =>
    produce(state, (draft: any) => {
      const items = Array.isArray(draft.items) ? draft.items : [];
      const discardedPkhs: string[] = items
        .filter((item: any) => item?.pendingInit)
        .map((item: any) => item?.address?.pkh)
        .filter((pkh: any) => typeof pkh === "string");
      draft.items = items.filter((item: any) => !item?.pendingInit);
      for (const pkh of discardedPkhs) {
        delete draft.secretKeys?.[pkh];
        for (const map of [
          draft.keyrings,
          draft.keyringSecretKeys,
          draft.pendingKeyringSecrets,
        ]) {
          for (const networkMap of Object.values(map ?? {}) as any[]) {
            if (networkMap && typeof networkMap === "object") {
              delete networkMap[pkh];
            }
          }
        }
        if (Array.isArray(draft.hiddenAccounts)) {
          draft.hiddenAccounts = draft.hiddenAccounts.filter(
            (hidden: string) => hidden !== pkh
          );
        }
      }
      delete draft.tzaDrafts;
    }),
  // WalletConnect removal only affects the main store.
  31: identity,
} as any;
