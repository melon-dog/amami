import { Accordion, Button, Card, Image, useDynamicModalActions } from "@amami/components";
import { type NFTBalanceWithOwner, artifactUri, mimeType, tokenName } from "@amami/core";
import { useGetOwnedAccount } from "@amami/state";
import { getIPFSurl } from "@amami/tezos";

import { AttributesAccordionItem } from "./drawer/AttributesAccordionItem";
import { PropertiesAccordionItem } from "./drawer/PropertiesAccordionItem";
import { TagsSection } from "./drawer/TagsSection";
import { JsValueWrap } from "../../components/AccountDrawer/JsValueWrap";
import { FormPage as SendNFTForm } from "../../components/SendFlow/NFT/FormPage";

export const NFTDrawerCard = ({ nft }: { nft: NFTBalanceWithOwner }) => {
  const url = getIPFSurl(artifactUri(nft));
  const fallbackUrl = getIPFSurl(nft.displayUri);
  const getAccount = useGetOwnedAccount();
  const { openWith } = useDynamicModalActions();
  const isVideo = mimeType(nft)?.startsWith("video/");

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
          <div className="relative block-121.5 inline-121.5">
            {isVideo ? (
              <>
                <div className="absolute z-1 block-121.5 inline-121.5">
                  <video
                    autoPlay
                    className="object-contain block-full inline-full"
                    loop
                    muted
                    playsInline
                    src={url}
                  />
                </div>
                <Image
                  className="
                    absolute inset-bs-0 z-0 object-contain blur-[20px]
                    block-121.5 inline-121.5
                  "

                  // use the displayUri as the base for blurry effect
                  alt={name}
                  src={fallbackUrl}
                />
              </>
            ) : (
              <>
                <Image
                  className="
                    absolute z-1 object-contain block-121.5 inline-121.5
                  "
                  alt={name}
                  src={url}
                />

                <Image
                  className="
                    absolute inset-bs-0 z-0 object-contain blur-[20px]
                    block-121.5 inline-121.5
                  "
                  alt={name}

                  data-testid="nft-image"
                  src={url}
                />
              </>
            )}
          </div>
          {Number(nft.balance) > 1 && (
            <p
              className="
                absolute z-3 ms-4 -mbs-9.5 inline rounded-lg
                bg-[rgba(33,33,33,0.75)] px-2 block-6
              "
              data-testid="nft-owned-count"
            >
              {"x" + nft.balance}
            </p>
          )}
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
