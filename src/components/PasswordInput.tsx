import { Button, Input, InputGroup, usePasswordValidation } from "@amami/components";
import { type ComponentProps, useEffect, useState } from "react";
import { type FieldValues, type Path, useFormContext } from "react-hook-form";

import { EyeIcon, EyeSlashIcon } from "../assets/icons";
import { FormLabel } from "./FormLabel";

// <T extends FieldValues> is needed to be compatible with the useForm's type parameter (FormData)
// <U extends Path<T>> makes sure that we can pass in only valid inputName that exists in FormData
type PasswordInputProps<T extends FieldValues, U extends Path<T>> = {
  inputName: U;
  label?: string;
  placeholder?: string;
  isStrengthCheckEnabled?: boolean;
  strengthMode?: "password" | "passphrase";
  isVisibilityLocked?: boolean;
  required?: string | boolean;
  validate?: (val: string) => string | boolean;
} & Omit<ComponentProps<typeof Input>, "required">;

// TODO: add an error message and make it nested under FormControl
export const PasswordInput = <T extends FieldValues, U extends Path<T>>({
  inputName,
  label = "Password",
  placeholder = "Enter your password",
  required = "Password is required",
  isStrengthCheckEnabled = false,
  strengthMode = "password",
  isVisibilityLocked = false,
  validate,
  ...rest
}: PasswordInputProps<T, U>) => {
  const { register } = useFormContext<T>();
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const { validatePasswordStrength, PasswordStrengthBar } = usePasswordValidation({
    color: "var(--color-surface-muted)",
    inputName,
    mode: strengthMode,
  });

  useEffect(() => {
    // A disabled input does not always fire blur in Chromium, so hide the
    // password explicitly when it stops being editable.
    if (isVisibilityLocked || rest.disabled) {
      setShowPassword(false);
    }
  }, [isVisibilityLocked, rest.disabled]);

  const isPasswordVisible = showPassword && !isVisibilityLocked;

  const handleValidate = (val: string) => {
    if (validate) {
      const validationResult = validate(val);

      if (isStrengthCheckEnabled && validationResult === true) {
        return validatePasswordStrength(val);
      }

      return validationResult;
    } else if (isStrengthCheckEnabled) {
      return validatePasswordStrength(val);
    }
  };

  return (
    <>
      <FormLabel htmlFor={inputName}>{label}</FormLabel>
      <InputGroup
        className="mbs-3"
        onBlur={event => {
          if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
            setShowPassword(false);
          }
        }}
        endElement={
          isVisibilityLocked ? undefined : (
            <Button
              aria-label={showPassword ? "Hide password" : "Show password"}
              aria-pressed={showPassword}
              onClick={() => setShowPassword(val => !val)}
              onMouseDown={event => event.preventDefault()}
              unstyled
            >
              {showPassword ? (
                <EyeSlashIcon data-testid="eye-slash-icon" />
              ) : (
                <EyeIcon data-testid="eye-icon" />
              )}
            </Button>
          )
        }
      >
        <Input
          aria-label={label}
          autoComplete="off"
          id={inputName}
          placeholder={placeholder}
          type={isPasswordVisible ? "text" : "password"}
          {...register(inputName, {
            required,
            validate: handleValidate,
          })}
          {...rest}
        />
      </InputGroup>
      {isStrengthCheckEnabled && PasswordStrengthBar}
    </>
  );
};
