import type { ImportedData } from "@/lib/dataImport";

export type OverwriteResult =
  | { ok: true; data: ImportedData }
  | { ok: false; error: string };

export function buildOverwrite(imported: ImportedData): OverwriteResult {
  const { items, activeProfileId } = imported.profiles;

  if (items.length === 0) {
    return { ok: false, error: "The file has no profiles, so nothing was imported." };
  }

  const activeExists = items.some((profile) => profile.id === activeProfileId);
  const fallback = items.find((profile) => profile.isDefault) ?? items[0]!;

  return {
    ok: true,
    data: {
      ...imported,
      profiles: { items, activeProfileId: activeExists ? activeProfileId : fallback.id },
    },
  };
}
