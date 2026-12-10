import { type NFTBalance, metadataUri, mimeType, royalties } from "@amami/core";
import { useSelectedNetwork } from "@amami/state";
import { parsePkh } from "@amami/tezos";
import { Accordion, Table } from "@amami/components";

import { type CSSProperties } from "react";

import { AddressPill } from "../../../components/AddressPill/AddressPill";
import { TruncatedTextWithTooltip } from "../../../components/TruncatedTextWithTooltip";
import { TzktLink } from "../../../components/TzktLink";

const royaltiesFormatter = new Intl.NumberFormat("en-US", {
  maximumFractionDigits: 2,
});

const CreatorElement = ({ nft }: { nft: NFTBalance }) => {
  if (!nft.metadata.creators || nft.metadata.creators.length === 0) {
    return <>-</>;
  }
  const firstCreator = nft.metadata.creators[0];
  if (firstCreator.startsWith("tz")) {
    return <AddressPill className="me-1" address={parsePkh(firstCreator)} />;
  }
  return <TruncatedTextWithTooltip maxLength={15} text={firstCreator} />;
};

export const PropertiesAccordionItem = ({
  nft,
  style,
  unmountOnClose,
}: {
  nft: NFTBalance;
  style: CSSProperties;
  unmountOnClose?: boolean;
}) => {
  const royaltyShares = royalties(nft);
  const totalRoyalties = royaltyShares.reduce((acc, royalty) => acc + royalty.share, 0);
  const formattedRoyalties = royaltiesFormatter.format(totalRoyalties);

  const network = useSelectedNetwork();

  return (
    <Accordion.Item className="bg-gray-800" style={style}>
      <Accordion.ItemTrigger className="p-4">
        <h2 className="flex-1 text-start text-base/tight font-semibold">Properties</h2>
        <Accordion.ItemIndicator />
      </Accordion.ItemTrigger>

      <Accordion.ItemContent unmountOnClose={unmountOnClose}>
        <Accordion.ItemBody className="px-4 pbs-2 pbe-5">
          <Table.ScrollArea>
            <Table.Root variant="line">
              <Table.Body className="text-[14px]">
                <Table.Row className="
                  rounded-lg border-be border-gray-700 bg-gray-900
                ">
                  <Table.Cell
                    className="
                      rounded-ss-lg p-[16px_0_16px_15px] pe-0 text-gray-400
                      inline-[20%]
                    "
                    data-testid="nft-editions"
                  >
                    Editions:
                  </Table.Cell>
                  <Table.Cell
                    className="
                      border-e border-gray-700 p-[16px_0_16px_5px] inline-[30%]
                    "
                    data-testid="nft-editions-value"
                  >
                    {nft.totalSupply || "?"}
                  </Table.Cell>

                  <Table.Cell className="
                    p-[16px_0_16px_15px] text-gray-400 inline-[20%]
                  ">
                    Token ID:
                  </Table.Cell>
                  <Table.Cell className="
                    rounded-se-lg p-[16px_0_16px_5px] inline-[30%]
                  ">
                    {nft.tokenId}
                  </Table.Cell>
                </Table.Row>
                <Table.Row className="border-be border-gray-700 bg-gray-800">
                  <Table.Cell
                    className="p-[16px_0_16px_15px] text-gray-400"
                    data-testid="nft-royalty"
                  >
                    Royalties
                    {royaltyShares.length > 1 ? " (" + royaltyShares.length + ")" : ""}:
                  </Table.Cell>
                  <Table.Cell
                    className="border-e border-gray-700 p-[16px_0_16px_5px]"
                    data-testid="nft-royalty-value"
                  >
                    {royaltyShares.length > 0 ? formattedRoyalties + "%" : "-"}
                  </Table.Cell>
                  <Table.Cell className="p-[16px_0_16px_15px] text-gray-400" data-testid="nft-mime">
                    MIME type:
                  </Table.Cell>
                  <Table.Cell className="p-[16px_0_16px_5px] inline-[30%]" data-testid="nft-mime-value">
                    {mimeType(nft) || "-"}
                  </Table.Cell>
                </Table.Row>

                <Table.Row className="border-be border-gray-700 bg-gray-900">
                  <Table.Cell className="p-[16px_0_16px_15px] text-gray-400">Contract:</Table.Cell>
                  <Table.Cell className="
                    border-e border-gray-700 p-[16px_0_16px_5px]
                  ">
                    <AddressPill className="me-1" address={parsePkh(nft.contract)} />
                  </Table.Cell>
                  <Table.Cell className="p-[16px_0_16px_15px] text-gray-400">Metadata:</Table.Cell>
                  <Table.Cell className="p-[16px_0_16px_5px] inline-[30%]">
                    <div className="flex items-center gap-1">
                      <span>TzKT</span>
                      <TzktLink url={metadataUri(nft, network)} />
                    </div>
                  </Table.Cell>
                </Table.Row>

                <Table.Row className="border-be border-gray-700 bg-gray-800">
                  <Table.Cell
                    className="p-[16px_0_16px_15px] text-gray-400"
                    data-testid="nft-creator"
                  >
                    Creator:
                  </Table.Cell>
                  <Table.Cell
                    className="border-e border-gray-700 p-[16px_0_16px_5px]"
                    data-testid="nft-creator-value"
                  >
                    <CreatorElement nft={nft} />
                  </Table.Cell>
                  <Table.Cell className="p-[16px_0_16px_15px] text-gray-400">License:</Table.Cell>
                  <Table.Cell className="p-[16px_0_16px_5px] inline-[30%]">
                    <TruncatedTextWithTooltip maxLength={15} text={nft.metadata.rights || "-"} />
                  </Table.Cell>
                </Table.Row>
              </Table.Body>
            </Table.Root>
          </Table.ScrollArea>
        </Accordion.ItemBody>
      </Accordion.ItemContent>
    </Accordion.Item>
  );
};
