// Network and token metadata reach link components from persisted state and
// indexer payloads, so anchors must never resolve to an executable scheme.
// Browsers ignore leading whitespace and embedded control characters while
// parsing a scheme, so any such href is rejected outright.
const SAFE_HREF = /^(?:https?:\/\/|mailto:|\/(?!\/))/;

// Covers whitespace, C0 control characters and DEL; non-ASCII code points
// never contribute to scheme parsing.
const isUnsafeHrefCharacter = (character: string) => {
  const codePoint = character.codePointAt(0) ?? 0;

  return codePoint <= 0x20 || codePoint === 0x7f;
};

/**
 * Returns the href when it targets an allowed scheme (http, https, mailto or a
 * same-origin path), and `undefined` for anything else (javascript:, data:,
 * protocol-relative hosts, or scheme smuggling through control characters).
 */
export const safeExternalHref = (href?: string | null): string | undefined => {
  const value = href?.trim();

  if (
    !value
    || value.includes("\\")
    || !SAFE_HREF.test(value)
    || Array.from(value).some(isUnsafeHrefCharacter)
  ) {
    return undefined;
  }

  if (value.startsWith("/")) {
    return value;
  }

  try {
    const url = new URL(value);

    if (
      (url.protocol !== "http:" && url.protocol !== "https:" && url.protocol !== "mailto:")
      || (url.protocol !== "mailto:" && (!url.hostname || url.username || url.password))
    ) {
      return undefined;
    }

    return value;
  } catch {
    return undefined;
  }
};
