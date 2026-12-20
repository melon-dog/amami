import { Checkbox, Field, Input } from "@amami/components";
import { useState } from "react";

import { FormErrorMessage } from "../FormErrorMessage";
import {
  type RescueKeyMaterial,
  parseRescueSecretKey,
} from "./rescueKeyInput";

export type CustomRescueKeyState = {
  enabled: boolean;
  key?: RescueKeyMaterial;
  error?: string;
};

/**
 * Optional advanced input to use an existing SLH-DSA rescue key instead of a
 * freshly generated one.
 */
export const CustomRescueKeyField = ({
  onChange,
  disabled,
}: {
  onChange: (state: CustomRescueKeyState) => void;
  disabled?: boolean;
}) => {
  const [enabled, setEnabled] = useState(false);
  const [value, setValue] = useState("");
  const [error, setError] = useState<string>();

  const report = (next: {
    enabled: boolean;
    value: string;
  }): void => {
    if (!next.enabled) {
      onChange({ enabled: false });
      return;
    }
    if (next.value.trim() === "") {
      onChange({ enabled: true });
      return;
    }
    try {
      onChange({ enabled: true, key: parseRescueSecretKey(next.value) });
    } catch (caught) {
      onChange({
        enabled: true,
        error: caught instanceof Error ? caught.message : String(caught),
      });
    }
  };

  const toggle = (checked: boolean) => {
    setEnabled(checked);
    if (!checked) {
      setValue("");
      setError(undefined);
    }
    report({ enabled: checked, value: checked ? value : "" });
  };

  const update = (next: string) => {
    setValue(next);
    try {
      parseRescueSecretKey(next);
      setError(undefined);
    } catch (caught) {
      setError(next.trim() === "" ? undefined : (caught as Error).message);
    }
    report({ enabled, value: next });
  };

  return (
    <div className="flex flex-col gap-3">
      <Checkbox.Root
        checked={enabled}
        data-testid="custom-rescue-key-toggle"
        disabled={disabled}
        onCheckedChange={({ checked }) => toggle(checked)}
      >
        <Checkbox.HiddenInput />
        <Checkbox.Control>
          <Checkbox.Indicator />
        </Checkbox.Control>
        <Checkbox.Label>Use my own rescue key</Checkbox.Label>
      </Checkbox.Root>
      {enabled && (
        <Field.Root invalid={!!error}>
          <Input
            autoComplete="off"
            data-testid="custom-rescue-key-input"
            disabled={disabled}
            onChange={event => update(event.target.value)}
            placeholder="SLsk…"
            type="password"
            value={value}
          />
          {error ? (
            <FormErrorMessage>{error}</FormErrorMessage>
          ) : (
            <p className="mbs-1 text-xs text-gray-450">
              Paste an SLH-DSA-SHA2-128s secret key. Reusing one key across
              accounts links them publicly.
            </p>
          )}
        </Field.Root>
      )}
    </div>
  );
};
