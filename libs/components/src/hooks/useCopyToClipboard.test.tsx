import { act, renderHook } from "../testUtils";
import { useCopyToClipboard } from "./useCopyToClipboard";

describe("useCopyToClipboard", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.clearAllTimers();
    vi.useRealTimers();
  });

  it("copies with the given writer and clears the feedback after the duration", async () => {
    const writeText = vi.fn();
    const { result } = renderHook(() =>
      useCopyToClipboard({ feedbackDuration: 1000, writeText })
    );

    await act(async () => {
      await result.current.copy("hello");
    });

    expect(writeText).toHaveBeenCalledWith("hello");
    expect(result.current.copied).toBe(true);

    act(() => {
      vi.advanceTimersByTime(1000);
    });

    expect(result.current.copied).toBe(false);
  });

  it("restarts the feedback timer on every copy", async () => {
    const writeText = vi.fn();
    const { result } = renderHook(() =>
      useCopyToClipboard({ feedbackDuration: 1000, writeText })
    );

    await act(async () => {
      await result.current.copy("first");
    });
    act(() => {
      vi.advanceTimersByTime(800);
    });
    await act(async () => {
      await result.current.copy("second");
    });
    act(() => {
      vi.advanceTimersByTime(800);
    });

    expect(result.current.copied).toBe(true);

    act(() => {
      vi.advanceTimersByTime(200);
    });

    expect(result.current.copied).toBe(false);
  });

  it("returns the error and keeps the feedback hidden when the write fails", async () => {
    const error = new Error("denied");
    const { result } = renderHook(() =>
      useCopyToClipboard({ writeText: () => Promise.reject(error) })
    );

    let copyError: unknown;
    await act(async () => {
      copyError = await result.current.copy("secret");
    });

    expect(copyError).toBe(error);
    expect(result.current.copied).toBe(false);
  });

  it("resets the feedback on demand", async () => {
    const { result } = renderHook(() => useCopyToClipboard({ writeText: vi.fn() }));

    await act(async () => {
      await result.current.copy("hello");
    });
    expect(result.current.copied).toBe(true);

    act(() => {
      result.current.reset();
    });

    expect(result.current.copied).toBe(false);
  });

  it("clears the feedback timer on unmount", async () => {
    const clearTimeoutSpy = vi.spyOn(global, "clearTimeout");
    const { result, unmount } = renderHook(() =>
      useCopyToClipboard({ writeText: vi.fn() })
    );

    await act(async () => {
      await result.current.copy("hello");
    });
    unmount();

    expect(clearTimeoutSpy).toHaveBeenCalled();
  });
});
