import { CustomError } from "@amami/utils";

import { UNSUPPORTED_SCHEME_ERROR } from "./errors";
import { mlDsa44Scheme } from "./schemes/ml-dsa";
import { slhDsaSha2_128sScheme } from "./schemes/slh-dsa";
import { type SchemeId, type SignatureScheme } from "./types";

export const signatureSchemes: Record<SchemeId, SignatureScheme> = {
  "ml-dsa-44": mlDsa44Scheme,
  "slh-dsa-sha2-128s": slhDsaSha2_128sScheme,
};

export const getScheme = (id: SchemeId): SignatureScheme => {
  const scheme = (signatureSchemes as Partial<Record<string, SignatureScheme>>)[id];
  if (!scheme) {
    throw new CustomError(`${UNSUPPORTED_SCHEME_ERROR} ${id}`);
  }
  return scheme;
};
