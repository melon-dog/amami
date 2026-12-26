import {
  CURVE_PATH,
  DERIVATION_PATH_PATH,
  MULTISIG_COMPARISON_PATH,
  MULTISIG_TUTORIAL_PATH,
  TZ4_PATH,
} from "../guides/constants";
import { CSV_SPECS_PATH } from "../specs/constants";

export const GUIDE_LINKS = [
  { href: DERIVATION_PATH_PATH, label: "Derivation paths" },
  { href: CURVE_PATH, label: "Signing curves" },
  { href: TZ4_PATH, label: "tz4 accounts" },
  { href: MULTISIG_COMPARISON_PATH, label: "Contract vs native multisig" },
  { href: MULTISIG_TUTORIAL_PATH, label: "Multisig tutorial" },
  { href: CSV_SPECS_PATH, label: "CSV file specs" },
];
