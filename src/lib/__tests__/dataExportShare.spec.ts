import { afterEach, describe, expect, it, vi } from "vitest";
import { shareJson } from "../dataExport";

type ShareData = { files: File[] };
type ShareFn = (data: ShareData) => Promise<void>;

function setDevice(options: { touch: boolean; canShare?: boolean; share?: ShareFn }) {
  vi.stubGlobal("matchMedia", () => ({ matches: options.touch }));
  Object.defineProperty(navigator, "canShare", {
    configurable: true,
    value: options.canShare === undefined ? undefined : () => options.canShare,
  });
  Object.defineProperty(navigator, "share", {
    configurable: true,
    value: options.share ?? (() => Promise.resolve()),
  });
}

describe("shareJson", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    Reflect.deleteProperty(navigator, "canShare");
    Reflect.deleteProperty(navigator, "share");
  });

  it("is unsupported on a desktop pointer", async () => {
    setDevice({ touch: false, canShare: true });

    expect(await shareJson("export.json", { a: 1 })).toBe("unsupported");
  });

  it("is unsupported when the browser cannot share files", async () => {
    setDevice({ touch: true, canShare: false });

    expect(await shareJson("export.json", { a: 1 })).toBe("unsupported");
  });

  it("shares the export as a JSON file on a touch device", async () => {
    const share = vi.fn<ShareFn>().mockResolvedValue(undefined);
    setDevice({ touch: true, canShare: true, share });

    expect(await shareJson("export.json", { a: 1 })).toBe("shared");

    const shared = share.mock.calls[0]![0];
    expect(shared.files[0]!.name).toBe("export.json");
    expect(shared.files[0]!.type).toBe("application/json");
  });

  it("reports a cancelled share without throwing", async () => {
    const share = vi.fn<ShareFn>().mockRejectedValue(new DOMException("cancelled", "AbortError"));
    setDevice({ touch: true, canShare: true, share });

    expect(await shareJson("export.json", { a: 1 })).toBe("cancelled");
  });

  it("rethrows other share errors", async () => {
    const share = vi.fn<ShareFn>().mockRejectedValue(new Error("boom"));
    setDevice({ touch: true, canShare: true, share });

    await expect(shareJson("export.json", { a: 1 })).rejects.toThrow("boom");
  });
});