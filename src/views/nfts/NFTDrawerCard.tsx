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
        <h2 className="mbs-4 mbe-3.5 text-base/tight font-semibold" data-testid="nft-name">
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
        <AttributesAccordionItem nft={nft} unmountOnClose />
        <PropertiesAccordionItem nft={nft} unmountOnClose />

        <Accordion.Item>
          <Accordion.ItemTrigger className="px-0 py-4">
            <h2 className="flex-1 text-start text-sm font-semibold text-gray-400">JSON</h2>
            <Accordion.ItemIndicator />
          </Accordion.ItemTrigger>
          <Accordion.ItemContent unmountOnClose>
            <Accordion.ItemBody className="pbe-4">
              <JsValueWrap className="border border-gray-700" value={nft} />
            </Accordion.ItemBody>
          </Accordion.ItemContent>
        </Accordion.Item>
      </Accordion.Root>
    </div>
  );
};
