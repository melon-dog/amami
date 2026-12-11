import { BigNumber } from "bignumber.js";

export const safeExternalUrl = (
  value: string | undefined,
  pathSegments: Array<string | number> = []
): string | undefined => {
  if (!value) {
    return undefined;
  }

  try {
    const url = new URL(value);
    if (url.protocol !== "https:" && url.protocol !== "http:") {
      return undefined;
    }

    if (pathSegments.length === 0) {
      return url.toString();
    }

    const basePath = url.pathname.replace(/\/+$/, "");
    url.pathname = `${basePath}/${pathSegments.map(segment => encodeURIComponent(String(segment))).join("/")}`;
    return url.toString();
  } catch {
    return undefined;
  }
};

export function validateNonNegativeNumber(num: string): string | null {
  try {
    const val = new BigNumber(num);
    if (!val.isFinite() || val.isLessThan(0)) {
      return null;
    }
    return val.toFixed();
  } catch {
    return null;
  }
}
