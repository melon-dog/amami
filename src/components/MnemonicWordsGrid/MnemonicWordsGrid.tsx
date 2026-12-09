import { MnemonicAutocomplete, cn } from "@amami/components";
import { range } from "@amami/utils";
import { type ComponentProps } from "react";
import { type FieldValues, type Path } from "react-hook-form";

import { MnemonicWordIndex } from "../Onboarding/MnemonicWordIndex";

type AutocompleteProps = ComponentProps<typeof MnemonicAutocomplete>;

export const MnemonicWordsGrid = <T extends FieldValues>({
  wordCount,
  inputNamePrefix = "word",
  inputProps,
  listProps,
  validate,
  className,
}: {
  wordCount: number;
  inputNamePrefix?: string;
  inputProps?: AutocompleteProps["inputProps"];
  listProps?: AutocompleteProps["listProps"];
  validate?: AutocompleteProps["validate"];
  className?: string;
}) => (
  <div
    className={cn(
      "flex flex-wrap gap-3 overflow-y-auto pbe-5 max-block-[50vh]",
      className
    )}
  >
    {range(wordCount).map(index => {
      const inputName = `${inputNamePrefix}${index}` as Path<T>;

      return (
        <div
          className="
            flex flex-1 basis-29.5 rounded-sm border border-gray-500 bg-gray-800
            p-1 text-sm block-9.5 min-inline-max
          "
          key={index}
        >
          <MnemonicWordIndex className="pbs-1" index={index} />
          <MnemonicAutocomplete
            inputName={inputName}
            inputProps={inputProps}
            listProps={listProps}
            validate={validate}
          />
        </div>
      );
    })}
  </div>
);
