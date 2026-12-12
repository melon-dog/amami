import { type ImplicitAddress } from "@amami/tezos";
import { Accordion, Capsule } from "@amami/components";

import { AddressPill } from "../AddressPill/AddressPill";

export const MultisigApprovers = ({
  signers,
  threshold,
}: {
  signers: ImplicitAddress[];
  threshold: number;
}) => (
  <Accordion.Root className="mbs-6 border-be border-gray-800" collapsible>
    <Accordion.Item>
      <Accordion.ItemTrigger className="
        group px-0 py-3
        focus-visible:outline-2 focus-visible:outline-green
      ">
        <h2 className="
          flex-1 text-start text-sm text-gray-400 transition-colors
          group-hover:text-white
        ">
          Approvers
        </h2>
        <Capsule className="
          me-3 rounded-md bg-gray-800 px-2 py-0.5 text-gray-300
        ">
          {threshold} of {signers.length}
        </Capsule>
        <Accordion.ItemIndicator />
      </Accordion.ItemTrigger>
      <Accordion.ItemContent>
        <Accordion.ItemBody className="pbe-4">
          <div className="flex flex-wrap gap-2" data-testid="multisig-tag-section">
            {signers.map(signer => (
              <AddressPill key={signer.pkh} address={signer} />
            ))}
          </div>
        </Accordion.ItemBody>
      </Accordion.ItemContent>
    </Accordion.Item>
  </Accordion.Root>
);
