import { describe, expect, it } from "vitest";
import { buildOverwrite } from "@/lib/dataImportApply";
import { importedData, profile } from "@/lib/__tests__/importFixture";

describe("buildOverwrite", () => {
  it("returns the content of the file", () => {
    const imported = importedData();

    expect(buildOverwrite(imported)).toEqual({ ok: true, data: imported });
  });

  it("keeps the active profile of the file", () => {
    const result = buildOverwrite(importedData());

    expect(result.ok && result.data.profiles.activeProfileId).toBe("p1");
  });

  it("activates the default profile when the file has no active profile", () => {
    const imported = importedData((file) => {
      file.data.profiles.items = [{ ...profile, id: "p2", isDefault: false }, profile];
      file.data.profiles.activeProfileId = null;
    });
    const result = buildOverwrite(imported);

    expect(result.ok && result.data.profiles.activeProfileId).toBe("p1");
  });

  it("activates the first profile when none is the default", () => {
    const imported = importedData((file) => {
      file.data.profiles.items = [
        { ...profile, id: "p2", isDefault: false },
        { ...profile, id: "p3", isDefault: false },
      ];
      file.data.profiles.activeProfileId = null;
    });
    const result = buildOverwrite(imported);

    expect(result.ok && result.data.profiles.activeProfileId).toBe("p2");
  });

  it("refuses a file without profiles", () => {
    const imported = importedData((file) => {
      file.data.profiles.items = [];
      file.data.profiles.activeProfileId = null;
    });
    const result = buildOverwrite(imported);

    expect(result.ok).toBe(false);
    expect(!result.ok && result.error).toMatch(/no profiles/i);
  });
});
