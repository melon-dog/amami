import {
  AspectRatio,
  Capsule,
  CloseButton,
  Image,
  Portal,
  Separator,
  Spinner,
  useDisclosure,
} from "./primitives";
import { act, fireEvent, render, renderHook, screen } from "../testUtils";

describe("Separator", () => {
  it("exposes its orientation", () => {
    render(<Separator orientation="vertical" />);

    expect(screen.getByRole("separator")).toHaveAttribute("aria-orientation", "vertical");
  });
});

describe("Spinner", () => {
  it("is announced as a loading status", () => {
    render(<Spinner />);

    expect(screen.getByRole("status")).toHaveAttribute("aria-label", "Loading");
  });
});

describe("CloseButton", () => {
  it("is labelled and forwards clicks", () => {
    const onClick = vi.fn();
    render(<CloseButton onClick={onClick} />);

    fireEvent.click(screen.getByRole("button", { name: "Close" }));

    expect(onClick).toHaveBeenCalledTimes(1);
  });
});

describe("Portal", () => {
  it("renders outside its React parent", () => {
    const { container } = render(
      <div>
        <Portal>
          <span>portalled</span>
        </Portal>
      </div>
    );

    expect(container).not.toContainElement(screen.getByText("portalled"));
    expect(screen.getByText("portalled")).toBeInTheDocument();
  });
});

describe("AspectRatio", () => {
  it("applies the requested ratio", () => {
    render(<AspectRatio data-testid="ratio" ratio={2} />);

    expect(screen.getByTestId("ratio")).toHaveStyle({ aspectRatio: "2" });
  });
});

describe("Image", () => {
  it("switches to the fallback source when loading fails", () => {
    render(<Image alt="preview" fallbackSrc="fallback.png" src="broken.png" />);

    const image = screen.getByRole("img", { name: "preview" });
    expect(image).toHaveAttribute("src", "broken.png");

    fireEvent.error(image);

    expect(image).toHaveAttribute("src", "fallback.png");
  });
});

describe("Capsule", () => {
  it("applies the capsule typography rule", () => {
    render(<Capsule>tz1abc</Capsule>);

    expect(screen.getByText("tz1abc")).toHaveClass("font-mono", "text-xs/normal");
  });
});

describe("useDisclosure", () => {
  it("opens, toggles and closes", () => {
    const { result } = renderHook(() => useDisclosure());

    expect(result.current.open).toBe(false);

    act(() => result.current.onOpen());
    expect(result.current.open).toBe(true);

    act(() => result.current.onToggle());
    expect(result.current.open).toBe(false);

    act(() => result.current.onOpen());
    act(() => result.current.onClose());
    expect(result.current.open).toBe(false);
  });

  it("honours defaultOpen", () => {
    const { result } = renderHook(() => useDisclosure({ defaultOpen: true }));

    expect(result.current.open).toBe(true);
  });
});
