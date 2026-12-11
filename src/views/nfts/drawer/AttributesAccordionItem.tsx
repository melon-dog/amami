import { type NFTBalance } from "@amami/core";
import { Accordion } from "@amami/components";

import { DetailRow } from "../../../components/DetailRow";

export const AttributesAccordionItem = ({
  nft,
  unmountOnClose,
}: {
  nft: NFTBalance;
  unmountOnClose?: boolean;
}) => {
  const attributes = nft.metadata.attributes;
  if (!attributes || attributes.length === 0) {
    return null;
  }
  return (
    <Accordion.Item className="border-be border-gray-700" data-testid="attributes-section">
      <Accordion.ItemTrigger className="px-0 py-4">
        <h2 className="flex-1 text-start text-sm font-semibold text-gray-400">Attributes</h2>
        <Accordion.ItemIndicator />
      </Accordion.ItemTrigger>
      <Accordion.ItemContent unmountOnClose={unmountOnClose}>
        <Accordion.ItemBody className="pbe-4">
          {attributes.map((attribute, index) => (
            <DetailRow
              className={index === attributes.length - 1 ? "border-transparent" : undefined}
              data-testid="nft-attribute"
              key={attribute.name}
              label={attribute.name}
              value={attribute.value}
            />
          ))}
        </Accordion.ItemBody>
      </Accordion.ItemContent>
    </Accordion.Item>
  );
};
