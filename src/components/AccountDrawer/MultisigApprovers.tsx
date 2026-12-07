import { type ImplicitAddress } from "@amami/tezos";
import { Accordion } from "@amami/components";

import { AddressPill } from "../AddressPill/AddressPill";

export const MultisigApprovers = ({ signers }: { signers: ImplicitAddress[] }) => (
  <div className="mbs-10 -mbe-5 rounded-lg bg-gray-800 inline-full">
    <Accordion.Root className="p-3.75" collapsible>
      <Accordion.Item className="rounded-lg border-0 bg-gray-800" value="item-0">
        <Accordion.ItemTrigger className="flex-1 cursor-pointer p-0 text-start">
          <h2 className="text-base font-semibold inline-full">Approvers</h2>

          <Accordion.ItemIndicator className="cursor-pointer" />
        </Accordion.ItemTrigger>
        <Accordion.ItemContent className="p-0">
          <Accordion.ItemBody>
            <div className="mbs-5 flex flex-wrap gap-x-0 gap-y-3" data-testid="multisig-tag-section">
              {signers.map(signer => (
                <AddressPill className="me-3" key={signer.pkh} address={signer} />
              ))}
            </div>
          </Accordion.ItemBody>
        </Accordion.ItemContent>
      </Accordion.Item>
    </Accordion.Root>
  </div>
);
