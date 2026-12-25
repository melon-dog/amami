import { type MultisigAccount } from "@amami/core";
import { UnrecognizedMichelsonError, parseRawMichelson } from "@amami/multisig";
import { Accordion, JsonFrame, JsonViewer } from "@amami/components";

import { MultisigDecodedOperation } from "./MultisigDecodedOperation";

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
      <div className="rounded-md bg-danger/10 p-3 text-sm text-danger-light">
        Invalid michelson code: {parsed.message}
      </div>
    );
  }

  const { operations } = parsed;

  return (
    <div className="flex flex-col">
      {operations.map((operation, i) => (
        // it is safe to use index here because the array is static
        <div
          className={i < operations.length - 1 ? `
            border-be border-border pbe-3
          ` : undefined}
          key={i}
        >
          <MultisigDecodedOperation operation={operation} />
        </div>
      ))}
    </div>
  );
};

const UnrecognizedOperation = ({ rawMichelson }: { rawMichelson: string }) => (
  <Accordion.Root collapsible>
    <Accordion.Item className="border-be border-border" value="item-0">
      <Accordion.ItemTrigger className="
        group px-0 py-3
        focus-visible:outline-2 focus-visible:outline-primary
      ">
        <h2 className="
          flex-1 text-start text-xs font-semibold tracking-[0.08em]
          text-text-muted uppercase transition-colors
          group-hover:text-text
        ">
          Unrecognized operation
        </h2>
        <Accordion.ItemIndicator />
      </Accordion.ItemTrigger>
      <Accordion.ItemContent>
        <Accordion.ItemBody className="pbe-3">
          <JsonFrame className="border-s-2 border-border ps-3" maxHeight="lg">
            <JsonViewer
              className="text-text"
              space={1}
              value={JSON.parse(rawMichelson)}
            />
          </JsonFrame>
        </Accordion.ItemBody>
      </Accordion.ItemContent>
    </Accordion.Item>
  </Accordion.Root>
);
