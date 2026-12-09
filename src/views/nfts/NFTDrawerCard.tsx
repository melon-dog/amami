import { Accordion, Button, Card, useDynamicModalActions } from "@amami/components";
import { type NFTBalanceWithOwner, tokenName } from "@amami/core";
import { useGetOwnedAccount } from "@amami/state";

import { AttributesAccordionItem } from "./drawer/AttributesAccordionItem";
import { PropertiesAccordionItem } from "./drawer/PropertiesAccordionItem";
import { TagsSection } from "./drawer/TagsSection";
import { NFTDrawerMedia } from "./NFTDrawerMedia";
import { JsValueWrap } from "../../components/AccountDrawer/JsValueWrap";
import { NFTOwnedCountBadge } from "../../components/NFTOwnedCountBadge";
import { FormPage as SendNFTForm } from "../../components/SendFlow/NFT/FormPage";

export const NFTDrawerCard = ({ nft }: { nft: NFTBalanceWithOwner }) => {
  const getAccount = useGetOwnedAccount();
  const { openWith } = useDynamicModalActions();

  const name = tokenName(nft);

  const accordionItemStyle = {
    border: "none",
    borderRadius: "8px",
    marginBottom: "20px",
  };
  return (
    <div>
      <Card.Root className="rounded-md! bg-gray-800 block-133.5 inline-133.5">
        <Card.Body className="relative p-6">
          <NFTDrawerMedia nft={nft}>
            <NFTOwnedCountBadge
              balance={nft.balance}
              className="inset-s-4 inset-be-3.5 block-6"
            />
          </NFTDrawerMedia>
        </Card.Body>
      </Card.Root>

      <TagsSection nft={nft} />

      {name && (
        <h2 className="mbs-4 mbe-3.5 text-lg/tight font-semibold" data-testid="nft-name">
          {name}
        </h2>
      )}

      {nft.metadata.description && (
        <p className="text-sm/normal text-gray-400" data-testid="nft-description">
          {nft.metadata.description}
        </p>
      )}

      <Button
        className="mbs-5"
        onClick={() => openWith(<SendNFTForm nft={nft} sender={getAccount(nft.owner)} />)}
      >
        Send
      </Button>

      <Accordion.Root className="mbs-8" multiple>
        <AttributesAccordionItem nft={nft} style={accordionItemStyle} unmountOnClose />
        <PropertiesAccordionItem nft={nft} style={accordionItemStyle} unmountOnClose />

        <Accordion.Item className="bg-gray-800" style={accordionItemStyle}>
          <Accordion.ItemTrigger className="p-4">
            <h2 className="flex-1 text-start text-base/tight font-semibold">JSON</h2>
            <Accordion.ItemIndicator />
          </Accordion.ItemTrigger>
          <Accordion.ItemContent unmountOnClose>
            <Accordion.ItemBody className="px-4 pbs-2 pbe-5">
              <JsValueWrap value={nft} />
            </Accordion.ItemBody>
          </Accordion.ItemContent>
        </Accordion.Item>
      </Accordion.Root>
    </div>
  );
};
