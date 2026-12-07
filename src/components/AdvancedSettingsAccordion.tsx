import { FormLabel } from "./FormLabel";
import { type Estimation, TEZ, TEZ_DECIMALS, mutezToTez, tezToMutez } from "@amami/tezos";
import { Accordion, Field, Input, InputGroup } from "@amami/components";

import { type ChangeEvent, useState } from "react";
import { useFormContext } from "react-hook-form";

import { getSmallestUnit, makeValidateDecimals } from "./SendFlow/utils";

type AdvancedSettingsAccordionProps = {
  index?: number;
};

export const AdvancedSettingsAccordion = ({ index = 0 }: AdvancedSettingsAccordionProps) => {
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
      <Accordion.Item className="rounded-lg border-0 bg-gray-800" value="item-0">
        <Accordion.ItemTrigger className="px-4 py-2">
          <h2 className="my-2.5 flex-1 text-start text-base font-semibold">Advanced</h2>
          <Accordion.ItemIndicator />
        </Accordion.ItemTrigger>
        <Accordion.ItemContent>
          <Accordion.ItemBody className="flex gap-4 px-4 pbs-2 pbe-5">
            <Field.Root className="flex-1">
              <FormLabel className="text-[14px]">Fee</FormLabel>
              <InputGroup endElement={TEZ}>
                <Input
                  className="pe-7! text-[14px]"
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
              <FormLabel className="text-[14px]">Gas Limit</FormLabel>
              <Input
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
              <FormLabel className="text-[14px]">Storage Limit</FormLabel>
              <Input
                {...register(`executeParams.${index}.storageLimit`, {
                  valueAsNumber: true,
                  required: true,
                })}
                placeholder="0"
                type="number"
              />
            </Field.Root>
          </Accordion.ItemBody>
        </Accordion.ItemContent>
      </Accordion.Item>
    </Accordion.Root>
  );
};
