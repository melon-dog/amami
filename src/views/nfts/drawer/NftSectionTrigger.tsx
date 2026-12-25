import { Accordion } from "@amami/components";

/** Section trigger shared by the NFT drawer accordions. */
export const NftSectionTrigger = ({ title }: { title: string }) => (
  <Accordion.ItemTrigger className="
    group px-0 py-4
    focus-visible:outline-2 focus-visible:outline-primary
  ">
    <h2 className="
      flex-1 text-start text-xs font-semibold tracking-[0.08em] text-text-muted
      uppercase transition-colors
      group-hover:text-text
    ">
      {title}
    </h2>
    <Accordion.ItemIndicator />
  </Accordion.ItemTrigger>
);
