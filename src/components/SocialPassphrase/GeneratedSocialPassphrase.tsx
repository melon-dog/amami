import { Button, Checkbox } from "@amami/components";
import { useState } from "react";

import { useToast } from "../../hooks/useToast";
import { FileCopyIcon } from "../../assets/icons";
import { MnemonicWordIndex } from "../Onboarding/MnemonicWordIndex";

const CHECKBOX_ITEMS = [
  "I understand that this passphrase is required to recover my social accounts.",
  "I have saved it in a safe place.",
  "I understand that if I lose it, I cannot recover my social accounts and the app cannot reset it.",
  "I understand it is not my Google/X password and the app never sends it anywhere.",
] as const;

export const GeneratedSocialPassphrase = ({
  passphrase,
  onContinue,
  onUseExisting,
  isLoading = false,
  continueLabel = "Continue",
}: {
  passphrase: string;
  onContinue: () => void | Promise<void>;
  onUseExisting?: () => void;
  isLoading?: boolean;
  continueLabel?: string;
}) => {
  const toast = useToast();
  const [checked, setChecked] = useState<boolean[]>(() => CHECKBOX_ITEMS.map(() => false));
  const allChecked = checked.every(Boolean);

  const copy = () => {
    const electronAPI = (window as unknown as { electronAPI?: typeof window.electronAPI })
      .electronAPI;
    electronAPI?.clipboardWriteText(passphrase);
    setTimeout(() => electronAPI?.clipboardClear(), 30_000);
    toast({ description: "Social passphrase copied to clipboard", status: "success" });
  };

  return (
    <div className="flex flex-col">
      <div className="
        flex flex-wrap gap-2 overflow-y-auto select-none max-block-[40vh]
      ">
        {passphrase.split(" ").map((word, index) => (
          <div
            className="
              flex flex-1 basis-31.5 rounded-sm border border-gray-500 p-1.5
              min-inline-max
            "
            key={index}
          >
            <MnemonicWordIndex index={index} />
            <p
              className="font-mono text-sm whitespace-nowrap"
              data-testid={`social-passphrase-word-${index}`}
            >
              {word}
            </p>
          </div>
        ))}
      </div>

      <Button className="mbs-3 inline-full" onClick={copy} type="button" variant="outline">
        <FileCopyIcon className="stroke-gray-450" />
        Copy passphrase
      </Button>

      <div className="mbs-5 flex flex-col gap-3">
        {CHECKBOX_ITEMS.map((item, index) => (
          <Checkbox.Root
            checked={checked[index]}
            className="items-start gap-2"
            key={item}
            onCheckedChange={value =>
              setChecked(current =>
                current.map((isChecked, i) => (i === index ? value.checked === true : isChecked))
              )
            }
          >
            <Checkbox.HiddenInput />
            <Checkbox.Control>
              <Checkbox.Indicator />
            </Checkbox.Control>
            <Checkbox.Label>
              <span className="text-sm text-gray-400">{item}</span>
            </Checkbox.Label>
          </Checkbox.Root>
        ))}
      </div>

      <Button
        className="mbs-6 inline-full"
        disabled={!allChecked || isLoading}
        loading={isLoading}
        loadingText={continueLabel}
        onClick={() => void onContinue()}
        size="lg"
        type="button"
      >
        {continueLabel}
      </Button>

      {onUseExisting && (
        <Button
          className="mbs-3 inline-full"
          onClick={onUseExisting}
          type="button"
          variant="tertiary"
        >
          I already have a social passphrase
        </Button>
      )}
    </div>
  );
};
