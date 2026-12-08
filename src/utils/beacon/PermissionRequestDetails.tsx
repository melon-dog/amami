import { type PermissionRequestOutput } from "@tezos-x/octez.connect-wallet";
import { Accordion } from "@amami/components";

import { memo } from "react";

import { JsValueWrap } from "../../components/AccountDrawer/JsValueWrap";

export const PermissionRequestDetails = memo(function PermissionRequestDetails({
  request,
}: {
  request: PermissionRequestOutput;
}) {
  return (
    <>
      <Accordion.Root className="mbs-6" collapsible={true}>
        <Accordion.Item className="rounded-lg border-0 bg-gray-800" value="details">
          <Accordion.ItemTrigger className="px-3.75">
            <h2 className="
              my-2.5 flex-1 text-start text-sm font-semibold text-gray-400
            ">
              Details
            </h2>
            <Accordion.ItemIndicator />
          </Accordion.ItemTrigger>
          <Accordion.ItemContent>
            <Accordion.ItemBody className="px-3.75 pbe-3.75">
              <JsValueWrap className="overflow-auto max-block-50" value={request} />
            </Accordion.ItemBody>
          </Accordion.ItemContent>
        </Accordion.Item>
      </Accordion.Root>

      <p className="mbs-4 text-xs text-gray-450">
        Suspicious dApp?{" "}
        <a
          className="underline"
          href="mailto:JackTezos@proton.me"
          rel="noopener noreferrer"
          target="_blank"
        >
          Report
        </a>
      </p>
    </>
  );
});
