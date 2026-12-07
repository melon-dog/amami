import { type NFTBalance } from "@amami/core";
import { Accordion, Card } from "@amami/components";

import { type CSSProperties } from "react";

export const AttributesAccordionItem = ({
  nft,
  style,
  unmountOnClose,
}: {
  nft: NFTBalance;
  style: CSSProperties;
  unmountOnClose?: boolean;
}) => {
  const attributes = nft.metadata.attributes;
  if (!attributes || attributes.length === 0) {
    return null;
  }
  return (
    <Accordion.Item
      className="bg-gray-800"

      data-testid="attributes-section"
      style={style}
    >
      <Accordion.ItemTrigger className="p-4">
        <h2 className="flex-1 text-start text-base/tight font-semibold">Attributes</h2>
        <Accordion.ItemIndicator />
      </Accordion.ItemTrigger>
      <Accordion.ItemContent unmountOnClose={unmountOnClose}>
        <Accordion.ItemBody className="px-4 pbs-2 pbe-5">
          <div className="ms-0 flex flex-wrap gap-2.5">
            {attributes.map(attr => (
              <div className="flex-1" key={attr.name} data-testid="nft-attribute">
                <Card.Root className="mbe-0.5 bg-gray-700 block-32 inline-40">
                  <Card.Body className="p-4">
                    {/* TODO: make it display long attributes https://app.asana.com/0/0/1204721073861946/f */}
                    <p className="text-sm text-gray-400">{attr.name}</p>
                    <h2 className="text-base font-semibold">{attr.value}</h2>
                  </Card.Body>
                </Card.Root>
              </div>
            ))}
          </div>
        </Accordion.ItemBody>
      </Accordion.ItemContent>
    </Accordion.Item>
  );
};
