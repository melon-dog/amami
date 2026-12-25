import { type CSSProperties } from "react";
import { type FieldValues, type Path, type RegisterOptions } from "react-hook-form";

// <T extends FieldValues> is needed to be compatible with the useForm's type parameter (FormData)
// <U extends Path<T>> makes sure that we can pass in only valid inputName that exists in FormData

export type BaseProps<T extends FieldValues, U extends Path<T>> = {
  isDisabled?: boolean;
  isLoading?: boolean;
  inputName: U;
  allowUnknown: boolean;
  label: string;
  placeholder?: string;
  suggestionsPlacement?: "bottom" | "top" | "auto";
  onUpdate?: (value: string) => void;
  validate?: RegisterOptions<T, U>["validate"];
  style?: CSSProperties;
  labelSize?: "default" | "sm";
  hideBalance?: boolean; // defaults to false
};
