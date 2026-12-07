import { mockNFTBalance } from "@amami/core";

import { SendNFTRecapTile } from "./SendNFTRecapTile";
import { render, screen } from "../../mocks/testUtils";

describe("<SendNFTRecapTile />", () => {
  it("renders the thumbnail in a fixed square container", () => {
    render(<SendNFTRecapTile nft={mockNFTBalance(1)} />);

    const row = screen.getByTestId("nft-name");
    const container = row.firstElementChild;
    const image = row.querySelector("img");

    expect(container).toHaveClass("shrink-0", "block-7.5", "inline-7.5");
    expect(image).toHaveClass("object-cover", "block-full", "inline-full");
  });
});
