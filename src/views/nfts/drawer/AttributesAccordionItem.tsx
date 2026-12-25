import { type NFTBalance } from "@amami/core";
import { Accordion, Capsule } from "@amami/components";

import { NftSectionTrigger } from "./NftSectionTrigger";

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
    <Accordion.Item
      className="border-be border-border"
      data-testid="attributes-section"
      value="attributes"
    >
      <NftSectionTrigger title="Attributes" />
      <Accordion.ItemContent unmountOnClose={unmountOnClose}>
        <Accordion.ItemBody className="pbe-4">
          <div className="flex flex-wrap gap-2">
            {attributes.map(attribute => (
              <Capsule
                className="
                  rounded-md bg-surface-raised px-2.5 py-1.5 min-inline-0
                "
                data-testid="nft-attribute"
                key={attribute.name}
              >
                <p className="text-text-muted">{attribute.name}</p>
                <p className="wrap-break-word text-text">{attribute.value}</p>
              </Capsule>
            ))}
          </div>
        </Accordion.ItemBody>
      </Accordion.ItemContent>
    </Accordion.Item>
  );
};
