import { beforeEach, describe, expect, it, vi } from "vitest";
import { createPinia, setActivePinia } from "pinia";
import * as dataExport from "@/lib/dataExport";
import { useDataExport } from "@/composables/useDataExport";

describe("useDataExport", () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    vi.restoreAllMocks();
  });

  it("downloads the file and shows a confirmation", async () => {
    const download = vi.spyOn(dataExport, "downloadJson").mockImplementation(() => {});
    const { status, message, exportData } = useDataExport();

    await exportData();

    expect(download).toHaveBeenCalledOnce();
    
    const payload = download.mock.calls[0]?.[1] as { data: { recipeBook: unknown } };
    expect(payload.data.recipeBook).toBeDefined();
    expect(status.value).toBe("success");
    expect(message.value).toMatch(/exported/i);
  });

  it("shows an error when the export fails", async () => {
    vi.spyOn(dataExport, "downloadJson").mockImplementation(() => {
      throw new Error("disk full");
    });
    const { status, message, exportData } = useDataExport();

    await exportData();

    expect(status.value).toBe("error");
    expect(message.value).toMatch(/could not export/i);
  });

  it("shares instead of downloading when the device can share", async () => {
    const download = vi.spyOn(dataExport, "downloadJson").mockImplementation(() => {});
    vi.spyOn(dataExport, "shareJson").mockResolvedValue("shared");
    const { status, exportData } = useDataExport();

    await exportData();

    expect(download).not.toHaveBeenCalled();
    expect(status.value).toBe("success");
  });

  it("shows nothing when the user cancels the share", async () => {
    const download = vi.spyOn(dataExport, "downloadJson").mockImplementation(() => {});
    vi.spyOn(dataExport, "shareJson").mockResolvedValue("cancelled");
    const { status, exportData } = useDataExport();

    await exportData();

    expect(download).not.toHaveBeenCalled();
    expect(status.value).toBe("idle");
  });

  it("clears the previous confirmation when a new share is cancelled", async () => {
    vi.spyOn(dataExport, "downloadJson").mockImplementation(() => {});
    vi.spyOn(dataExport, "shareJson")
      .mockResolvedValueOnce("shared")
      .mockResolvedValueOnce("cancelled");
    const { status, message, exportData } = useDataExport();

    await exportData();
    expect(status.value).toBe("success");

    await exportData();
    expect(status.value).toBe("idle");
    expect(message.value).toBe("");
  });
});
