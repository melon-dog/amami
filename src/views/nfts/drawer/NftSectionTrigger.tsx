import { Accordion, cn } from "@amami/components";

/** Section trigger shared by the NFT drawer accordions. */
export const NftSectionTrigger = ({
  title,
  mono = false,
}: {
  title: string;
  mono?: boolean;
}) => (
  <Accordion.ItemTrigger className="
    group px-0 py-4
    focus-visible:outline-2 focus-visible:outline-green
  ">
    <h2
      className={cn(
        `
          flex-1 text-start text-xs font-semibold uppercase tracking-[0.08em]
          text-gray-400 transition-colors
          group-hover:text-white
        `,
        mono && "font-mono"
      )}
    >
      {title}
    </h2>
    <Accordion.ItemIndicator />
  </Accordion.ItemTrigger>
);
