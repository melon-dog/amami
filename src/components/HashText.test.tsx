import { truncateMiddle } from "@amami/tezos";

import { HASH_DISPLAY_LENGTH, HashText, truncateHash } from "./HashText";
import { render, screen } from "../mocks/testUtils";

const LONG_HASH = "oo1abcdefghijklmnopqrstuvwxyz0123456789ABCDEFGHIJKLMN";

describe("<HashText />", () => {
  it("truncates long hashes in the center to 33 characters", () => {
    expect(HASH_DISPLAY_LENGTH).toBe(33);
    expect(truncateHash(LONG_HASH)).toBe(truncateMiddle(LONG_HASH, 33));
    expect(truncateHash(LONG_HASH)).toHaveLength(33);
  });

  it("renders the truncated hash with the full value as title", () => {
    render(<HashText data-testid="hash" hash={LONG_HASH} />);

    const hash = screen.getByTestId("hash");
    expect(hash).toHaveTextContent(truncateMiddle(LONG_HASH, 33));
    expect(hash).not.toHaveTextContent(LONG_HASH);
    expect(hash).toHaveAttribute("title", LONG_HASH);
  });

  it("keeps short hashes unchanged", () => {
    render(<HashText data-testid="hash" hash="abcdef123456" />);

    expect(screen.getByTestId("hash")).toHaveTextContent("abcdef123456");
  });
});
