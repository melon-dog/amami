import { PROHIBITED_CHARACTERS } from "@amami/state";
import { type Network } from "@amami/tezos";
import { z } from "zod";

const isValidUrl = (value: string) => {
  try {
    const url = new URL(value);

    return url.hostname.length > 0 && (url.protocol === "http:" || url.protocol === "https:");
  } catch {
    return false;
  }
};

const urlScheme = (urlType: string) =>
  z
    .string()
    .min(1, { error: `${urlType} URL is required` })
    .refine(isValidUrl, { error: `Enter a valid ${urlType} URL` })
    .startsWith("https://", { error: `${urlType} URL must be secure and start with 'https://'` });

export const getNetworkValidationScheme = (availableNetworks: Network[], network?: Network) =>
  z.object({
    name: network
      ? z.string().optional()
      : z
        .string()
        .min(1, { error: "Name is required" })
        .max(256, { error: "Name should not exceed 256 characters" })
        .refine(name => !PROHIBITED_CHARACTERS.some(char => name.includes(char)), {
          error: "Name contains special character(s)",
        })
        .refine(name => !availableNetworks.find(n => n.name === name), {
          error: "Network with this name already exists",
        }),
    rpcUrl: urlScheme("RPC"),
    tzktApiUrl: urlScheme("Tzkt API").or(z.literal("")),
    tzktExplorerUrl: urlScheme("Tzkt Explorer"),
    buyTezUrl: urlScheme("Buy tez").or(z.literal("")),
  });
