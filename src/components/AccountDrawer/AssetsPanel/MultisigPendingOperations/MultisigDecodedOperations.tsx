import { type MultisigAccount } from "@amami/core";
import { UnrecognizedMichelsonError, parseRawMichelson } from "@amami/multisig";
import { Accordion, Separator } from "@amami/components";

import { MultisigDecodedOperation } from "./MultisigDecodedOperation";
import { JsValueWrap } from "../../JsValueWrap";

type ParsedOperations =
  | { status: "success"; operations: ReturnType<typeof parseRawMichelson> }
  | { status: "unrecognized" }
  | { status: "error"; message: string };

const parseOperations = (rawMichelson: string, sender: MultisigAccount): ParsedOperations => {
  try {
    return { status: "success", operations: parseRawMichelson(rawMichelson, sender) };
  } catch (err: any) {
    if (err instanceof UnrecognizedMichelsonError) {
      return { status: "unrecognized" };
    }

    return { status: "error", message: err.message };
  }
};

export const MultisigDecodedOperations = ({
  rawMichelson,
  sender,
}: {
  rawMichelson: string;
  sender: MultisigAccount;
}) => {
  const parsed = parseOperations(rawMichelson, sender);

  if (parsed.status === "unrecognized") {
    return <UnrecognizedOperation rawMichelson={rawMichelson} />;
  }

  if (parsed.status === "error") {
    return (
      <div className="rounded-lg bg-gray-900 p-2.5 block-12.5">
        Invalid michelson code: {parsed.message}
      </div>
    );
  }

  const { operations } = parsed;

  return (
    <div className="rounded-lg bg-gray-900">
      {operations.map((operation, i) => (
        // it is safe to use index here because the array is static
        <div
          className="px-3.75 pbs-2.5 inline-full"
          key={i}
          style={{ paddingBottom: i < operations.length - 1 ? 0 : "15px" }}
        >
          <MultisigDecodedOperation operation={operation} />
          {i < operations.length - 1 && <Separator className="mbs-3.75" />}
        </div>
      ))}
    </div>
  );
};

const UnrecognizedOperation = ({ rawMichelson }: { rawMichelson: string }) => (
  <Accordion.Root className="
    mbe-2 rounded-lg border-gray-900 bg-gray-900 inline-full
  " collapsible>
    <Accordion.Item value="item-0">
      <Accordion.ItemTrigger>
        <h2 className="
          mbs-1.5 flex-1 text-start text-base font-semibold block-7.5
        ">
          Unrecognized operation
        </h2>
        <Accordion.ItemIndicator />
      </Accordion.ItemTrigger>
      <Accordion.ItemContent className="overflow-y-scroll pbe-3 block-100">
        <Accordion.ItemBody>
          <JsValueWrap space={1} value={JSON.parse(rawMichelson)} />
        </Accordion.ItemBody>
      </Accordion.ItemContent>
    </Accordion.Item>
  </Accordion.Root>
);
