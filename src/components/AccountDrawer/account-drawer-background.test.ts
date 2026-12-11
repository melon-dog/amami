import { mockMnemonicAccount } from "@amami/core";

import { accountDrawerBackground } from "./account-drawer-background";

describe("accountDrawerBackground", () => {
  it("fades the account color vertically from top to bottom", () => {
    const background = accountDrawerBackground(mockMnemonicAccount(0));

    expect(background).toMatch(
      /^linear-gradient\(to bottom, #[0-9a-f]{8} 0%, transparent (?:[\d.]+px|[\d.]+%)\)/
    );
    expect(background).not.toContain("radial-gradient");
  });
});
