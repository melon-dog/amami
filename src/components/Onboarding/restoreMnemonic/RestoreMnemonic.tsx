import { Button, MnemonicAutocomplete, NativeSelect } from "@amami/components";
import { useAsyncActionHandler } from "@amami/state";
import { detectRecoveryPhraseFormat, getPublicKeyPairFromSk } from "@amami/tezos";
import { mnemonic1 } from "@amami/test-utils";
import { CustomError, range } from "@amami/utils";

import { validateMnemonic } from "bip39";
import { useState } from "react";
import { type FieldValues, FormProvider, useForm } from "react-hook-form";

import { KeyIcon } from "../../../assets/icons";
import { IS_DEV } from "../../../env";
import { ModalContentWrapper } from "../ModalContentWrapper";
import { type OnboardingStep } from "../OnboardingStep";
import { SpecialRecoveryPhraseNotice } from "./SpecialRecoveryPhraseNotice";

const mnemonicSizes = [12, 15, 18, 24];

export const RestoreMnemonic = ({ goToStep }: { goToStep: (step: OnboardingStep) => void }) => {
  const form = useForm({
    mode: "onTouched",
  });

  const {
    handleSubmit,
    setValue,
    trigger,
    formState: { isValid },
  } = form;
  const { handleAsyncAction } = useAsyncActionHandler();
  const [mnemonicSize, setMnemonicSize] = useState(24);
  const [detectedPhrase, setDetectedPhrase] = useState<{
    secretKey: string;
    pkh: string;
  } | null>(null);

  const handleMnemonicSizeChange = (value: string) => {
    const size = Number(value);
    if (!mnemonicSizes.includes(size)) {
      return;
    }

    setMnemonicSize(prevSize => {
      // If the users reduces the size, we will trim the words down to the new size
      if (prevSize > size) {
        range(size, Math.max(...mnemonicSizes)).forEach(index => {
          setValue(`word${index}`, undefined);
        });
      }

      return size;
    });
    return trigger();
  };

  const pasteMnemonic = (mnemonic: string) =>
    handleAsyncAction(async () => {
      const words = mnemonic.split(" ");
      if (!mnemonicSizes.includes(words.length)) {
        throw new CustomError(`the mnemonic must be ${mnemonicSizes.join(", ")} words long`);
      }
      words.slice(0, mnemonicSize).forEach((word, i) => {
        setValue(`word${i}`, word);
      });
      return trigger();
    });

  const onSubmit = (data: FieldValues) =>
    handleAsyncAction(async () => {
      const mnemonic = Object.values(data).join(" ").trim();
      if (!validateMnemonic(mnemonic)) {
        const detected = detectRecoveryPhraseFormat(mnemonic);
        if (!detected) {
          throw new CustomError("Invalid Mnemonic");
        }
        const { pkh } = await getPublicKeyPairFromSk(detected.secretKey);
        setDetectedPhrase({ secretKey: detected.secretKey, pkh });
        return;
      }
      goToStep({
        type: "nameAccount",
        account: { type: "mnemonic", mnemonic: mnemonic },
      });
      return Promise.resolve();
    });

  if (detectedPhrase) {
    return (
      <SpecialRecoveryPhraseNotice
        onBack={() => setDetectedPhrase(null)}
        onConfirm={() =>
          goToStep({
            type: "nameAccount",
            account: { type: "secret_key", secretKey: detectedPhrase.secretKey },
          })
        }
        pkh={detectedPhrase.pkh}
      />
    );
  }

  return (
    <ModalContentWrapper
      icon={<KeyIcon className="block-6 inline-6" />}
      subtitle="Please fill in the Seed Phrase in sequence."
      title="Import Seed Phrase"
    >
      <div className="overflow-x-hidden">
        <FormProvider {...form}>
          <form onSubmit={handleSubmit(onSubmit)} style={{ width: "100%" }}>
            <div className="flex flex-col gap-4 inline-full">
              <NativeSelect.Root>
                <NativeSelect.Field
                  className="text-gray-450 block-12"
                  data-testid="select"
                  onChange={event => handleMnemonicSizeChange(event.target.value)}
                  value={mnemonicSize}
                >
                  {mnemonicSizes.reverse().map(value => (
                    <option key={value} value={value}>
                      {value} Words
                    </option>
                  ))}
                </NativeSelect.Field>
                <NativeSelect.Indicator />
              </NativeSelect.Root>

              <div
                className="
                  flex flex-wrap gap-3 overflow-y-auto pbe-5 max-block-[50vh]
                "
              >
                {range(mnemonicSize).map(index => {
                  const inputName = `word${index}`;
                  return (
                    <div
                      className="
                        flex flex-1 basis-29.5 rounded-sm border border-gray-500
                        bg-gray-800 p-1 text-sm block-9.5 min-inline-max
                      "
                      key={index}
                    >
                      <h2 className="
                        me-1.5 shrink-0 pbs-1 text-end font-mono text-sm
                        font-semibold text-gray-400 inline-4.75
                      ">
                        {index + 1}
                      </h2>

                      <MnemonicAutocomplete
                        inputName={inputName}
                        inputProps={{
                          className: `
                            block-full flex-auto border-0 text-sm
                            field-sizing-content inline-auto ps-0.5 pe-1
                            min-inline-0
                          `,
                          // eslint-disable-next-line @typescript-eslint/no-misused-promises
                          onPaste: async e => {
                            e.preventDefault();
                            const mnemonic = await navigator.clipboard.readText();
                            return pasteMnemonic(mnemonic);
                          },
                        }}
                        listProps={{ className: "w-[126px] mt-[38px] -ml-[5px]" }}
                      />
                    </div>
                  );
                })}
              </div>
              <Button className="inline-full" disabled={!isValid} size="lg" type="submit">
                Continue
              </Button>

              {IS_DEV && (
                <Button className="inline-full" onClick={() => pasteMnemonic(mnemonic1)} size="lg">
                  Enter test mnemonic (Dev only)
                </Button>
              )}
            </div>
          </form>
        </FormProvider>
      </div>
    </ModalContentWrapper>
  );
};
