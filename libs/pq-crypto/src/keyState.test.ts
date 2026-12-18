import { KEY_STATE_LIMIT_ERROR } from "./errors";
import { InMemoryKeyStateStore } from "./keyState";

describe("InMemoryKeyStateStore", () => {
  it("reserves strictly monotonic indices and persists before resolving", async () => {
    const persisted: number[] = [];
    const store = new InMemoryKeyStateStore({
      initialUsed: 2,
      persist: nextUsed => {
        persisted.push(nextUsed);
      },
    });

    await expect(store.peek()).resolves.toBe(2);
    await expect(store.reserve(5)).resolves.toBe(2);
    await expect(store.reserve(5)).resolves.toBe(3);
    await expect(store.peek()).resolves.toBe(4);
    expect(persisted).toEqual([3, 4]);
  });

  it("serializes concurrent reservations so no index is handed out twice", async () => {
    const store = new InMemoryKeyStateStore({
      persist: async () => {
        await Promise.resolve();
      },
    });

    const indices = await Promise.all(Array.from({ length: 10 }, () => store.reserve(10)));

    expect([...indices].sort((a, b) => a - b)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
  });

  it("rejects reservations once the limit is reached", async () => {
    const store = new InMemoryKeyStateStore();

    await expect(store.reserve(2)).resolves.toBe(0);
    await expect(store.reserve(2)).resolves.toBe(1);
    await expect(store.reserve(2)).rejects.toThrow(KEY_STATE_LIMIT_ERROR);
    await expect(store.peek()).resolves.toBe(2);
  });

  it("burns the slot when persistence fails and never returns it", async () => {
    const persist = vi.fn().mockRejectedValueOnce(new Error("storage unavailable"));
    const store = new InMemoryKeyStateStore({ persist });

    await expect(store.reserve(5)).rejects.toThrow("storage unavailable");
    await expect(store.peek()).resolves.toBe(1);
    await expect(store.reserve(5)).resolves.toBe(1);
  });

  it("validates initial index and limit arguments", () => {
    const store = new InMemoryKeyStateStore();

    expect(() => store.reserve(0)).toThrow("Invalid slot limit");
    expect(() => new InMemoryKeyStateStore({ initialUsed: -1 })).toThrow(
      "Invalid initial used index"
    );
  });
});
