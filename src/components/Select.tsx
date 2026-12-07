import { List } from "@amami/components";
import { useState } from "react";

import { ChevronDownIcon } from "../assets/icons";

type Option = { label: string; value: string };
export const Select = ({
  selected,
  options,
  onChange,
}: {
  selected: Option;
  options: Option[];
  onChange: (newValue: string) => void;
}) => {
  const [currentOption, setCurrentOption] = useState(selected);
  const [showOptions, setShowOptions] = useState(false);

  return (
    <div>
      <div
        className="
          flex cursor-pointer justify-between rounded-sm border border-gray-500
          bg-gray-800 p-[12px_15px_15px_15px] text-gray-300 block-12
          hover:border-gray-450
        "
        data-testid="select-input"
        onClick={() => setShowOptions(show => !show)}
      >
        <p className="text-sm">{currentOption.label}</p>
        <ChevronDownIcon className="mbs-0.5" />
      </div>
      {showOptions && (
        <List.Root
          className="
            absolute z-2 m-0 mbs-2 list-none rounded-lg border border-gray-500
            bg-gray-700 p-3.75 inline-full
          "
          data-testid="select-options"
        >
          {options.map(option => (
            <List.Item
              className="
                mbe-1.25 cursor-pointer rounded-sm bg-transparent p-2.75
                text-gray-300
                hover:bg-gray-500
              "

              key={option.value}
              onClick={() => {
                setShowOptions(false);
                setCurrentOption(option);
                onChange(option.value);
              }}
            >
              <p className="text-sm">{option.label}</p>
            </List.Item>
          ))}
        </List.Root>
      )}
    </div>
  );
};
