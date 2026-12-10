import {
  CodeSample,
  LegalList,
  LegalPage,
  LegalSection,
} from "../legal/legal-components";

const TEZ_EXAMPLE = `tz1VSUr8wwNhLAzempoch5d6hLRiTh8Cjcjb,1.5
tz1aSkwEot3L2kmUvcoxzjMomb9mvBNuzFK6,0.25`;

const TOKEN_EXAMPLE = `tz1VSUr8wwNhLAzempoch5d6hLRiTh8Cjcjb,10,KT1RJ6PbjHpwc3M5rw5s2Nbmefwbuwbdxton,0
tz1aSkwEot3L2kmUvcoxzjMomb9mvBNuzFK6,5,KT1RJ6PbjHpwc3M5rw5s2Nbmefwbuwbdxton`;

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
        Use exactly two columns: the recipient address and the amount in tez. Amounts use a dot as
        the decimal separator and cannot be negative. Empty columns are not ignored, so a trailing
        comma adds a third column and is rejected.
      </p>
      <CodeSample>{TEZ_EXAMPLE}</CodeSample>
    </LegalSection>

    <LegalSection title="Token transfers">
      <p>
        Use three or four columns: recipient, amount, token contract and, optionally, the token
        ID. The contract column is required and cannot be empty. If you omit the token ID or leave
        the fourth column empty, it defaults to <code>0</code>. The amount is expressed in the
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
          "Each row must have exactly 2 values for a tez transfer, or 3 or 4 for a token transfer. Empty columns are not ignored.",
          "The recipient must be a valid Tezos address.",
          "The amount must be a finite non-negative decimal number.",
          "A token transfer requires a non-empty, valid KT1 contract address.",
          "The token ID must be a non-negative integer and defaults to 0 when omitted or empty.",
          "If any row is invalid, the file is rejected and the error indicates the row number.",
        ]}
      />
    </LegalSection>
  </LegalPage>
);
