import { SigningKeySourceSelector } from "./SigningKeySourceSelector";
import { render, screen } from "../../mocks/testUtils";

const renderSelector = (props: {
  scheme: "ed25519" | "slh-dsa-sha2-128s";
  hasSeed: boolean;
}) =>
  render(
    <SigningKeySourceSelector
      hasSeed={props.hasSeed}
      onChange={vi.fn()}
      onSpecificKeyChange={vi.fn()}
      scheme={props.scheme}
      specificKey={{}}
      value={props.hasSeed ? "seed" : "random"}
    />
  );

describe("<SigningKeySourceSelector />", () => {
  it("offers seed derivation for post-quantum schemes with a seed", () => {
    renderSelector({ scheme: "slh-dsa-sha2-128s", hasSeed: true });

    expect(screen.getByTestId("signing-key-source-seed")).toBeInTheDocument();
  });

  it("hides seed derivation without a seed", () => {
    renderSelector({ scheme: "slh-dsa-sha2-128s", hasSeed: false });

    expect(
      screen.queryByTestId("signing-key-source-seed")
    ).not.toBeInTheDocument();
    expect(screen.getByTestId("signing-key-source-random")).toBeInTheDocument();
    expect(
      screen.getByTestId("signing-key-source-specific")
    ).toBeInTheDocument();
  });

  it("hides seed derivation for schemes without a standard derivation", () => {
    renderSelector({ scheme: "ed25519", hasSeed: true });

    expect(
      screen.queryByTestId("signing-key-source-seed")
    ).not.toBeInTheDocument();
  });
});
