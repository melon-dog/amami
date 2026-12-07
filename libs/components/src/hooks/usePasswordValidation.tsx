import { useEffect, useState } from "react";
import { useFormContext, useFormState } from "react-hook-form";
import { z } from "zod";
import zxcvbn from "zxcvbn";

export const PASSWORD_MIN_LENGTH = 12;

const DEFAULT_SCORE = 0;
const DEFAULT_COLOR = "var(--color-gray-500)";
const DEFAULT_PASSWORD_FIELD_NAME = "password";
const PASSWORD_REQUIREMENTS_COUNT = 4;
const STRENGTH_SECTIONS_COUNT = 3;

const WEAK_COLOR = "#E53E3E";
const MEDIUM_COLOR = "#D69E2E";
const STRONG_COLOR = "#38A169";

type PasswordStrengthBarProps = {
  score: number;
  color: string;
  hasError: boolean;
};

type UsePasswordValidationProps = {
  color?: string;
  inputName?: string;
};

const getPasswordSchema = () =>
  z
    .string()
    .min(PASSWORD_MIN_LENGTH, {
      error: `Password must be at least ${PASSWORD_MIN_LENGTH} characters long`,
    })
    .regex(/[A-Z]/, { error: "Password must contain at least one uppercase letter" })
    .regex(/\d/, { error: "Password must contain at least one number" })
    .regex(/[!@#$%^&*(),.?":{}|<>]/, {
      error: "Password must contain at least one special character",
    });

const getSectionColor = (index: number, score: number, baseColor: string) => {
  switch (score) {
    case 1:
    case 2:
      return index === 0 ? WEAK_COLOR : baseColor;
    case 3:
      return index <= 1 ? MEDIUM_COLOR : baseColor;
    case 4:
      return STRONG_COLOR;
    default:
      return baseColor;
  }
};

const PasswordStrengthBar = ({ score, color, hasError }: PasswordStrengthBarProps) => {
  const showPasswordStrengthText = !hasError && score === 4;

  return (
    <div className="mbs-3 flex flex-col gap-2">
      <div className="flex gap-1 block-1.5" data-testid="password-strength-bar">
        {Array.from({ length: STRENGTH_SECTIONS_COUNT }).map((_, index) => (
          <div
            className="flex-1 rounded-lg transition-colors duration-200"
            key={index}
            style={{ backgroundColor: getSectionColor(index, score, color) }}
          />
        ))}
      </div>
      {showPasswordStrengthText && (
        <p className="text-sm/normal" data-testid="password-strength-text">
          Your password is strong
        </p>
      )}
    </div>
  );
};

export const usePasswordValidation = (props: UsePasswordValidationProps = {}) => {
  const color = props.color ?? DEFAULT_COLOR;
  const inputName = props.inputName ?? DEFAULT_PASSWORD_FIELD_NAME;
  const [passwordScore, setPasswordScore] = useState(DEFAULT_SCORE);
  const { control } = useFormContext();
  const { errors, isDirty } = useFormState({ control });

  const passwordError = errors[inputName];

  useEffect(() => {
    // Set password score to default if the field is empty or the form was reset
    if (passwordError?.type === "required" || !isDirty) {
      setPasswordScore(DEFAULT_SCORE);
    }
  }, [isDirty, passwordError]);

  const validatePasswordStrength = (value: string) => {
    const result = zxcvbn(value);
    let schemaErrors = 0;

    try {
      getPasswordSchema().parse(value);
    } catch (error) {
      if (error instanceof z.ZodError) {
        schemaErrors = error.issues.length;
        return error.issues[0].message;
      }
    } finally {
      const requirementsMeetingPercentage =
        (PASSWORD_REQUIREMENTS_COUNT - schemaErrors) / PASSWORD_REQUIREMENTS_COUNT;
      setPasswordScore(Math.ceil(result.score * requirementsMeetingPercentage));
    }

    if (result.score < 4) {
      return result.feedback.suggestions.at(-1) ?? "Keep on, make the password more complex!";
    }

    return true;
  };

  return {
    validatePasswordStrength,
    PasswordStrengthBar: (
      <PasswordStrengthBar color={color} hasError={!!passwordError} score={passwordScore} />
    ),
  };
};
