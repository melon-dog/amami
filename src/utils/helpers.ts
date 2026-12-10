import { BigNumber } from "bignumber.js";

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
