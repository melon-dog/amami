import { type ComponentProps, useState } from "react";
import { Input, List, cn } from "../../ui";
import { wordlists } from "bip39";
import {
  type FieldValues,
  type Path,
  type RegisterOptions,
  useFormContext,
  useWatch,
} from "react-hook-form";

type MnemonicAutocompleteProps<T extends FieldValues, U extends Path<T>> = {
  inputName: U;
  validate?: RegisterOptions<T, U>["validate"];
  listProps?: ComponentProps<typeof List.Root>;
  inputProps?: ComponentProps<typeof Input>;
};

/**
 * Displays an input with autocomplete for bip39 mnemonic words.
 * It is not a fuzzy-search, it matches only the beginning of the word.
 * Has to be wrapped with FormProvider.
 *
 * @param inputName - name of the input (comes from the form this component is wrapped in)
 * @param validate - optional validation for the value in the input
 * @param inputProps - props for the input
 * @param listProps - props for the list of suggestions
 */
export const MnemonicAutocomplete = <T extends FieldValues, U extends Path<T>>({
  inputName,
  validate,
  inputProps,
  listProps,
}: MnemonicAutocompleteProps<T, U>) => {
  const [hidden, setHidden] = useState(true);

  const { control, register, setValue } = useFormContext<T>();

  const value = useWatch({ control, name: inputName });

  const matching = wordlists.EN.filter(
    word => typeof value === "string" && word.startsWith(value)
  ).sort();

  const showSuggestions =
    !hidden &&
    matching.length > 0 &&
    // if we found a single match there is no need in the suggestions
    (matching.length > 1 || matching[0] !== value);

  return (
    <>
      <Input
        autoComplete="off"
        data-testid="mnemonic-input"
        onFocus={() => setHidden(false)}
        placeholder="Type here"
        {...register(inputName, {
          required: "Required",
          validate,
          onChange: () => setHidden(false),
          onBlur: () => setHidden(true),
        })}
        {...inputProps}
        className={cn("font-mono", inputProps?.className)}
      />

      {showSuggestions && (
        <List.Root data-testid="suggestions" variant="suggestions" {...listProps}>
          {matching.map(word => (
            <List.Item
              className="z-1 px-1.75 pbs-0.5 font-mono text-sm font-semibold"

              key={word}
              data-testid="suggestion"
              onMouseDown={() => setValue(inputName, word as any)}
            >
              {word}
            </List.Item>
          ))}
        </List.Root>
      )}
    </>
  );
};
