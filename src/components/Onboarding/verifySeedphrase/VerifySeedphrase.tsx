import { Button, Field, MnemonicAutocomplete } from "@amami/components";
import { selectRandomElements } from "@amami/core";

import { useState } from "react";
import { FormProvider, useForm } from "react-hook-form";

import { DoubleCheckmarkIcon } from "../../../assets/icons";
import { IS_DEV } from "../../../env";
import { FormErrorMessage } from "../../FormErrorMessage";
import { ModalContentWrapper } from "../ModalContentWrapper";
import { type OnboardingStep, type VerifySeedphraseStep } from "../OnboardingStep";

export const VerifySeedphrase = ({
  goToStep,
  account,
}: {
  goToStep: (step: OnboardingStep) => void;
  account: VerifySeedphraseStep["account"];
}) => {
  const seedphraseArray = account.mnemonic.split(" ");
  const form = useForm({
    mode: "onTouched",
  });
  const {
    handleSubmit,
    formState: { errors, isValid },
  } = form;
  const [randomElements] = useState(selectRandomElements(seedphraseArray, 5));

  const onSubmit = () =>
    goToStep(
      account.social
        ? {
          type: "verifySocialPassphrase",
          account: { ...account, social: account.social },
        }
        : { type: "nameAccount", account }
    );

  return (
    <ModalContentWrapper
      icon={<DoubleCheckmarkIcon />}
      subtitle="To verify, please type in the word that corresponds to each sequence number."
      title="Verify Seed Phrase"
    >
      <div className="overflow-x-hidden overflow-y-auto inline-full">
        <FormProvider {...form}>
          <form onSubmit={handleSubmit(onSubmit)}>
            {randomElements.map((item, index) => {
              const inputName = `${item.index}`;
              const error = errors[inputName];

              return (
                <Field.Root className="mbe-3" key={index} invalid={!!error}>
                  <p
                    className="
                      absolute z-1 ms-1 mbs-3 text-end font-mono inline-6.5
                    "
                    data-testid="mnemonic-index"
                  >
                    {item.index + 1}
                  </p>

                  <div className="inline-full">
                    <MnemonicAutocomplete
                      inputName={inputName}
                      inputProps={{ className: "h-12 pl-9" }}
                      listProps={{ className: "mt-1.5" }}
                      validate={value => {
                        if (value !== item.value) {
                          return "Word doesn't match";
                        }
                      }}
                    />
                  </div>
                  {error?.message && <FormErrorMessage>{(error as any).message}</FormErrorMessage>}
                </Field.Root>
              );
            })}
            <Button className="mbs-5 inline-full" disabled={!isValid} size="lg" type="submit">
              Continue
            </Button>

            {IS_DEV && (
              <Button className="mbs-3 inline-full" onClick={onSubmit} size="lg">
                Bypass (Dev only)
              </Button>
            )}
          </form>
        </FormProvider>
      </div>
    </ModalContentWrapper>
  );
};
