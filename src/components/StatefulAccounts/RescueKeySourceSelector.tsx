import { Button } from "@amami/components";

import {
  CustomRescueKeyField,
  type CustomRescueKeyState,
} from "./CustomRescueKeyField";
import { KeySourceWarning } from "./KeySourceWarning";

export type RescueKeySource = "seed" | "random" | "custom";

type Option = {
  value: RescueKeySource;
  title: string;
};

const OPTIONS: Option[] = [
  { value: "seed", title: "Seed" },
  { value: "random", title: "Random" },
  { value: "custom", title: "Specific" },
];

const DESCRIPTIONS: Record<
  "account" | "batch",
  Record<RescueKeySource, string>
> = {
  account: {
    seed: "Derives a different rescue key for each address from your seed phrase. You only need to keep the seed you already have, and the resulting keys are not linked on-chain. The derivation scheme is provisional and may change.",
    random:
      "Generates a brand-new rescue key, independent from your seed phrase. It cannot be re-derived, so you must back it up separately.",
    custom:
      "Uses an SLH-DSA rescue key you already hold offline. It is convenient if you already wrote one down, but reusing it across addresses links them publicly.",
  },
  batch: {
    seed: "Each address derives its own rescue key from its seed, so they are not linked on-chain. Only addresses with a seed phrase can use this option.",
    random:
      "One random rescue key shared by every selected account. It cannot be re-derived, so back it up separately. Sharing it links the accounts publicly.",
    custom:
      "One rescue key you already hold offline, shared by every selected account. Reusing it links the accounts publicly.",
  },
};

/** Lets the user choose where the rescue key of an upgrade comes from. */
export const RescueKeySourceSelector = ({
  value,
  onChange,
  hasSeed,
  onCustomRescueKeyChange,
  context = "account",
}: {
  value: RescueKeySource;
  onChange: (value: RescueKeySource) => void;
  hasSeed: boolean;
  onCustomRescueKeyChange: (state: CustomRescueKeyState) => void;
  context?: "account" | "batch";
}) => {
  const options = hasSeed
    ? OPTIONS
    : OPTIONS.filter(option => option.value !== "seed");
  const selected = options.find(option => option.value === value) ?? options[0];

  return (
    <div className="flex flex-col gap-3">
      <p className="m-0 text-xs font-semibold text-gray-300">Rescue key</p>
      <div aria-label="Rescue key source" className="flex gap-2" role="group">
        {options.map(option => (
          <Button
            aria-pressed={selected.value === option.value}
            className="flex-1"
            data-testid={`rescue-key-source-${option.value}`}
            key={option.value}
            onClick={() => onChange(option.value)}
            size="sm"
            type="button"
            variant={selected.value === option.value ? "primary" : "secondary"}
          >
            {option.title}
          </Button>
        ))}
      </div>
      <p
        className="m-0 text-xs text-gray-400"
        data-testid="rescue-key-source-details"
      >
        {DESCRIPTIONS[context][selected.value]}
      </p>
      {selected.value === "random" && <KeySourceWarning kind="random" />}
      {selected.value === "custom" && <KeySourceWarning kind="specific" />}
      {selected.value === "custom" && (
        <CustomRescueKeyField
          alwaysOn
          onChange={onCustomRescueKeyChange}
          showHint={false}
        />
      )}
    </div>
  );
};
