import { Button } from "@amami/components";

import {
  CustomRescueKeyField,
  type CustomRescueKeyState,
} from "./CustomRescueKeyField";

export type RescueKeySource = "seed" | "random" | "custom";

type Option = {
  value: RescueKeySource;
  title: string;
  description: string;
};

const OPTIONS: Option[] = [
  {
    value: "seed",
    title: "Seed",
    description:
      "Derives a different rescue key for each address from your seed phrase. You only need to keep the seed you already have, and the resulting keys are not linked on-chain. The derivation scheme is provisional and may change.",
  },
  {
    value: "random",
    title: "Random",
    description:
      "Generates a brand-new rescue key, independent from your seed phrase. It cannot be re-derived, so you must back it up separately.",
  },
  {
    value: "custom",
    title: "Specific",
    description:
      "Uses an SLH-DSA rescue key you already hold offline. It is convenient if you already wrote one down, but reusing it across addresses links them publicly.",
  },
];

/** Lets the user choose where the rescue key of an upgrade comes from. */
export const RescueKeySourceSelector = ({
  value,
  onChange,
  hasSeed,
  onCustomRescueKeyChange,
}: {
  value: RescueKeySource;
  onChange: (value: RescueKeySource) => void;
  hasSeed: boolean;
  onCustomRescueKeyChange: (state: CustomRescueKeyState) => void;
}) => {
  const options = hasSeed
    ? OPTIONS
    : OPTIONS.filter(option => option.value !== "seed");
  const selected = options.find(option => option.value === value) ?? options[0];

  return (
    <div className="flex flex-col gap-3">
      <p className="m-0 text-xs font-semibold text-gray-300">Rescue key</p>
      <div
        aria-label="Rescue key source"
        className="flex gap-2"
        role="group"
      >
        {options.map(option => (
          <Button
            aria-pressed={selected.value === option.value}
            className="flex-1"
            data-testid={`rescue-key-source-${option.value}`}
            key={option.value}
            onClick={() => onChange(option.value)}
            size="sm"
            type="button"
            variant={
              selected.value === option.value ? "primary" : "secondary"
            }
          >
            {option.title}
          </Button>
        ))}
      </div>
      <p
        className="m-0 text-xs text-gray-400"
        data-testid="rescue-key-source-details"
      >
        {selected.description}
      </p>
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
