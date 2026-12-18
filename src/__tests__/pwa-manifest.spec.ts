import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { pwaManifest } from "../../pwa.manifest";

describe("pwaManifest", () => {
  it("identifies the app and opens it standalone", () => {
    expect(pwaManifest.name).toBe("SmartPantry");
    expect(pwaManifest.short_name).toBe("SmartPantry");
    expect(pwaManifest.display).toBe("standalone");
    expect(pwaManifest.start_url).toBe("/");
  });

  it("uses the app theme color", () => {
    expect(pwaManifest.theme_color).toBe("#f5f0e6");
    expect(pwaManifest.background_color).toBe("#f5f0e6");
  });

  it("declares 192, 512 and maskable icons", () => {
    const icons = pwaManifest.icons ?? [];
    const sizes = icons.map((icon) => icon.sizes);
    expect(sizes).toContain("192x192");
    expect(sizes).toContain("512x512");
    expect(icons.some((icon) => icon.purpose === "maskable")).toBe(true);
  });

  it("only references icon files that exist in public", () => {
    for (const icon of pwaManifest.icons ?? []) {
      expect(existsSync(resolve(__dirname, "../../public", icon.src))).toBe(true);
    }
  });
});
