import { FormLabel } from "./FormLabel";
import { type Estimation, TEZ, TEZ_DECIMALS, mutezToTez, tezToMutez } from "@amami/tezos";
import { Accordion, Field, Input, InputGroup } from "@amami/components";

import { type ChangeEvent, type ReactNode, useState } from "react";
import { useFormContext } from "react-hook-form";

import { getSmallestUnit, makeValidateDecimals } from "./SendFlow/utils";

type AdvancedSettingsAccordionProps = {
  index?: number;
  /** Extra settings rendered in the same Advanced item, below the fee fields. */
  children?: ReactNode;
};

export const AdvancedSettingsAccordion = ({
  index = 0,
  children,
}: AdvancedSettingsAccordionProps) => {
  const {
    register,
    getValues,
    setValue,
    formState: { errors },
  } = useFormContext<{
    executeParams: Estimation[];
  }>();

  const [tezFee, setTezFee] = useState<string>(
    mutezToTez(getValues().executeParams[index].fee).toFixed()
  );

  const handleFeeChange = (event: ChangeEvent<HTMLInputElement>) => {
    const newFeeValue = event.target.value;

    if (makeValidateDecimals(TEZ_DECIMALS)(newFeeValue) === true) {
      setTezFee(newFeeValue);

      if (newFeeValue) {
        setValue(`executeParams.${index}.fee`, tezToMutez(newFeeValue).toNumber());
      }
    }
  };

  return (
    <Accordion.Root className="mbs-4" collapsible>
      <Accordion.Item className="border-bs border-border" value="item-0">
        <Accordion.ItemTrigger
          className="px-0 py-2"
          data-testid="advanced-settings-toggle"
        >
          <span className="flex-1 font-mono text-xs font-medium text-text-muted">Advanced</span>
          <Accordion.ItemIndicator />
        </Accordion.ItemTrigger>
        <Accordion.ItemContent>
          <Accordion.ItemBody className="pbs-1 pbe-3">
            <div className="grid grid-cols-3 gap-3">
              <Field.Root className="flex-1">
                <FormLabel size="sm">Fee</FormLabel>
                <InputGroup endElement={TEZ}>
                  <Input
                    className="pe-7! text-sm block-10!"
                    onBlur={() =>
                      setTezFee(mutezToTez(getValues().executeParams[index].fee).toFixed())
                    }
                    onChange={handleFeeChange}
                    placeholder="0.000000"
                    step={getSmallestUnit(TEZ_DECIMALS)}
                    type="number"
                    value={tezFee}
                  />
                </InputGroup>
              </Field.Root>
              <Field.Root className="flex-1" invalid={!!errors.executeParams?.[index]?.gasLimit}>
                <FormLabel size="sm">Gas Limit</FormLabel>
                <Input
                  className="text-sm block-10!"
                  {...register(`executeParams.${index}.gasLimit`, {
                    valueAsNumber: true,
                    required: true,
                  })}
                  placeholder="0"
                  type="number"
                />
              </Field.Root>
              <Field.Root
                className="flex-1"
                invalid={!!errors.executeParams?.[index]?.storageLimit}
              >
                <FormLabel size="sm">Storage Limit</FormLabel>
                <Input
                  className="text-sm block-10!"
                  {...register(`executeParams.${index}.storageLimit`, {
                    valueAsNumber: true,
                    required: true,
                  })}
                  placeholder="0"
                  type="number"
                />
              </Field.Root>
            </div>
            {children}
          </Accordion.ItemBody>
        </Accordion.ItemContent>
      </Accordion.Item>
    </Accordion.Root>
  );
};
