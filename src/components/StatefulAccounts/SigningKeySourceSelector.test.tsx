import { SigningKeySourceSelector } from "./SigningKeySourceSelector";
import { render, screen } from "../../mocks/testUtils";

const renderSelector = (props: {
  scheme: "ed25519" | "slh-dsa-sha2-128s";
  hasSeed: boolean;
  value?: "seed" | "random" | "specific";
}) =>
  render(
    <SigningKeySourceSelector
      hasSeed={props.hasSeed}
      onChange={vi.fn()}
      onSpecificKeyChange={vi.fn()}
      scheme={props.scheme}
      specificKey={{}}
      value={props.value ?? (props.hasSeed ? "seed" : "random")}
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

  it("warns when the key cannot be derived from the seed", () => {
    renderSelector({ scheme: "slh-dsa-sha2-128s", hasSeed: true });
    expect(screen.queryByTestId("key-source-warning")).not.toBeInTheDocument();

    renderSelector({ scheme: "slh-dsa-sha2-128s", hasSeed: true, value: "random" });
    expect(screen.getAllByTestId("key-source-warning")[0]).toHaveTextContent(
      "This key is generated randomly"
    );

    renderSelector({ scheme: "slh-dsa-sha2-128s", hasSeed: true, value: "specific" });
    expect(screen.getAllByTestId("key-source-warning")).toHaveLength(2);
    expect(screen.getAllByTestId("key-source-warning")[1]).toHaveTextContent(
      "Keep this key safe"
    );
  });
});
