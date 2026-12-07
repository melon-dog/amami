/**
 * Deterministic 128-bit hex hash used for identicon colors and patterns.
 * It is intentionally local instead of pulling a hashing dependency.
 */
export const hashString = (value: string) => {
  let hash = 2166136261;

  for (let index = 0; index < value.length; index += 1) {
    hash = Math.imul(hash ^ value.charCodeAt(index), 16777619);
  }

  let state = hash >>> 0;
  let result = "";

  for (let block = 0; block < 4; block += 1) {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    result += (state >>> 0).toString(16).padStart(8, "0");
  }

  return result;
};
