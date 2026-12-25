import { Accordion, JsonViewer } from "@amami/components";

import { FormLabel } from "../FormLabel";

export const JsonAccordion = ({
  label,
  value,
}: {
  label: string;
  value: unknown;
}) => (
  <div>
    <FormLabel size="sm">{label}</FormLabel>
    <Accordion.Root collapsible={true}>
      <Accordion.Item className="border-be border-border" value="item-0">
        <Accordion.ItemTrigger className="
          group px-0 py-3
          focus-visible:outline-2 focus-visible:outline-primary
        ">
          <div className="
            flex-1 text-start font-mono text-xs font-semibold tracking-[0.08em]
            text-text-muted uppercase transition-colors
            group-hover:text-text
          ">
            JSON
          </div>
          <Accordion.ItemIndicator />
        </Accordion.ItemTrigger>
        <Accordion.ItemContent>
          <Accordion.ItemBody className="pbe-3">
            <JsonViewer
              className="border-s-2 border-border ps-3 text-text"
              value={value}
            />
          </Accordion.ItemBody>
        </Accordion.ItemContent>
      </Accordion.Item>
    </Accordion.Root>
  </div>
);
