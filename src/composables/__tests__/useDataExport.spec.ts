import { beforeEach, describe, expect, it, vi } from "vitest";
import { createPinia, setActivePinia } from "pinia";
import * as dataExport from "@/lib/dataExport";
import { useDataExport } from "@/composables/useDataExport";

describe("useDataExport", () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    vi.restoreAllMocks();
  });

  it("downloads the file and shows a confirmation", () => {
    const download = vi.spyOn(dataExport, "downloadJson").mockImplementation(() => {});
    const { status, message, exportData } = useDataExport();

    exportData();

    expect(download).toHaveBeenCalledOnce();
    
    const payload = download.mock.calls[0]?.[1] as { data: { recipeBook: unknown } };
    expect(payload.data.recipeBook).toBeDefined();
    expect(status.value).toBe("success");
    expect(message.value).toMatch(/exported/i);
  });

  it("shows an error when the export fails", () => {
    vi.spyOn(dataExport, "downloadJson").mockImplementation(() => {
      throw new Error("disk full");
    });
    const { status, message, exportData } = useDataExport();

    exportData();

    expect(status.value).toBe("error");
    expect(message.value).toMatch(/could not export/i);
  });
});