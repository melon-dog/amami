import { mockImplicitAddress } from "@amami/tezos";

import { Identicon } from "./Identicon";
import { ObjktLogosContext } from "../providers/ObjktLogosProvider";
import { fireEvent, render, screen } from "../mocks/testUtils";

const getIcon = () => screen.getByTestId("identicon");

describe("<Identicon />", () => {
  it("renders the automatic objkt avatar by default", () => {
    const address = mockImplicitAddress(0);

    render(<Identicon address={address} identiconSize={20} />);

    expect(getIcon()).toHaveAttribute(
      "src",
      `https://avatar.objkt.com/v1/${address.pkh}`
    );
  });

  it("renders the custom objkt logo when available", () => {
    const address = mockImplicitAddress(0);
    const logo = "https://assets.objkt.media/file/assets-004/h/tz1/logo";

    render(
      <ObjktLogosContext.Provider value={{ [address.pkh]: logo }}>
        <Identicon address={address} identiconSize={20} />
      </ObjktLogosContext.Provider>
    );

    expect(getIcon()).toHaveAttribute("src", logo);
  });

  it("falls back to the automatic avatar when the custom logo fails", () => {
    const address = mockImplicitAddress(0);
    const logo = "https://assets.objkt.media/file/assets-004/h/tz1/logo";

    render(
      <ObjktLogosContext.Provider value={{ [address.pkh]: logo }}>
        <Identicon address={address} identiconSize={20} />
      </ObjktLogosContext.Provider>
    );

    fireEvent.error(getIcon() as HTMLImageElement);

    expect(getIcon()).toHaveAttribute(
      "src",
      `https://avatar.objkt.com/v1/${address.pkh}`
    );
  });

  it("falls back to the local identicon when all remote avatars fail", () => {
    const address = mockImplicitAddress(0);

    render(<Identicon address={address} identiconSize={20} />);

    fireEvent.error(getIcon() as HTMLImageElement);

    expect(getIcon().tagName).toBe("CANVAS");
  });

  it("fills the container with the image at the requested size", () => {
    render(<Identicon address={mockImplicitAddress(0)} identiconSize={48} />);

    const icon = getIcon();
    expect(icon).toHaveStyle({ width: "48px", height: "48px" });
    expect(icon).toHaveClass("object-cover", "rounded-sm");
    expect(icon).not.toHaveClass("bg-white");
  });

  it("resets the fallback state when the address changes", () => {
    const first = mockImplicitAddress(0);
    const second = mockImplicitAddress(1);

    const { rerender } = render(<Identicon address={first} identiconSize={20} />);

    fireEvent.error(getIcon() as HTMLImageElement);
    expect(getIcon().tagName).toBe("CANVAS");

    rerender(<Identicon address={second} identiconSize={20} />);

    expect(getIcon()).toHaveAttribute(
      "src",
      `https://avatar.objkt.com/v1/${second.pkh}`
    );
  });
});
