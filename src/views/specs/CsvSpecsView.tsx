import { type PropsWithChildren } from "react";

import { LegalList, LegalPage, LegalSection } from "../legal/legal-components";

const TEZ_EXAMPLE = `tz1VSUr8wwNhLAzempoch5d6hLRiTh8Cjcjb,1.5
tz1aSkwEot3L2kmUvcoxzjMomb9mvBNuzFK6,0.25`;

const TOKEN_EXAMPLE = `tz1VSUr8wwNhLAzempoch5d6hLRiTh8Cjcjb,10,KT1RJ6PbjHpwc3M5rw5s2Nbmefwbuwbdxton,0
tz1aSkwEot3L2kmUvcoxzjMomb9mvBNuzFK6,5,KT1RJ6PbjHpwc3M5rw5s2Nbmefwbuwbdxton`;

const CodeSample = ({ children }: PropsWithChildren) => (
  <pre className="
    overflow-x-auto rounded-lg border border-gray-700 bg-gray-900 p-4 font-mono
    text-xs/5
  ">
    <code>{children}</code>
  </pre>
);

export const CsvSpecsView = () => (
  <LegalPage
    subtitle="Format reference for the batch transfers you load with Load CSV file."
    title="CSV file specs"
  >
    <LegalSection title="File format">
      <p>
        The file must be a plain CSV with comma-separated values. It must not contain a header
        row: the first line is already a transfer. Each row adds one operation to the batch, and
        nothing is sent until you review and submit the batch.
      </p>
    </LegalSection>

    <LegalSection title="Tez transfers">
      <p>
        Use two columns: the recipient address and the amount in tez. Amounts use a dot as the
        decimal separator and cannot be negative.
      </p>
      <CodeSample>{TEZ_EXAMPLE}</CodeSample>
    </LegalSection>

    <LegalSection title="Token transfers">
      <p>
        Use three or four columns: recipient, amount, token contract and, optionally, the token
        ID. If you omit the token ID it defaults to <code>0</code>. The amount is expressed in the
        token&apos;s display units, using its decimals.
      </p>
      <CodeSample>{TOKEN_EXAMPLE}</CodeSample>
      <p>
        The token must already be known to Amami so it can read its metadata and decimals. FA1.2
        and FA2 tokens are supported.
      </p>
    </LegalSection>

    <LegalSection title="Validation">
      <LegalList
        items={[
          "Each row must have between 2 and 4 values.",
          "The recipient must be a valid Tezos address.",
          "The amount must be a non-negative decimal number.",
          "The contract must be a valid KT1 address when present.",
          "The token ID must be a non-negative integer and defaults to 0.",
          "If any row is invalid, the file is rejected and the error indicates the row number.",
        ]}
      />
    </LegalSection>
  </LegalPage>
);
