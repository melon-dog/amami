import { ml_dsa44 } from "@noble/post-quantum/ml-dsa.js";

import { makeNobleScheme } from "./noble-scheme";

export const mlDsa44Scheme = makeNobleScheme({
  id: "ml-dsa-44",
  family: "lattice",
  noble: ml_dsa44,
});
