import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { flushPromises, mount, type VueWrapper } from "@vue/test-utils";
import { createPinia, setActivePinia } from "pinia";
import ImportDataSection from "@/components/settings/ImportDataSection.vue";
import { useProfileStore } from "@/stores/profile";
import { exportText, profile } from "@/lib/__tests__/importFixture";

let wrapper: VueWrapper;

beforeEach(() => {
  const pinia = createPinia();

  setActivePinia(pinia);
  useProfileStore().$patch({
    profiles: [{ ...profile, id: "old", name: "Old home" }],
    activeProfileId: "old",
  });
  wrapper = mount(ImportDataSection, { attachTo: document.body, global: { plugins: [pinia] } });
});

afterEach(() => {
  wrapper.unmount();
  document.body.innerHTML = "";
});

async function pickFile(content: string) {
  const input = wrapper.get('[data-testid="import-file-input"]');

  Object.defineProperty(input.element, "files", {
    value: [{ text: async () => content }],
    configurable: true,
  });
  await input.trigger("change");
  await flushPromises();
}

async function chooseOverwriteAndImport() {
  await pickFile(exportText());
  await wrapper.get('[data-testid="import-mode-overwrite"]').setValue(true);
  await wrapper.get('[data-testid="import-start"]').trigger("click");
  await flushPromises();
}

function inBody(testId: string) {
  return document.body.querySelector<HTMLElement>(`[data-testid="${testId}"]`);
}

const profileIds = () => useProfileStore().profiles.map((item) => item.id);

// US62
async function chooseMergeAndImport(content: string, useImported = false) {
  await pickFile(content);
  await wrapper.get('[data-testid="import-mode-merge"]').setValue(true);

  if (useImported) {
    await wrapper.get('[data-testid="import-conflict-use-imported"]').setValue(true);
  }

  await wrapper.get('[data-testid="import-start"]').trigger("click");
  await flushPromises();
}

// US62
const fileWithSameProfile = () =>
  exportText((file) => {
    file.data.profiles.items = [{ ...profile, id: "old", name: "From file" }];
    file.data.profiles.activeProfileId = "old";
  });

describe("ImportDataSection", () => {
  it("does not offer the import for an invalid file", async () => {
    await pickFile("not json");

    expect(wrapper.find('[data-testid="import-start"]').exists()).toBe(false);
  });

  it("keeps Import disabled until Overwrite is chosen", async () => {
    await pickFile(exportText());

    const start = wrapper.get('[data-testid="import-start"]');

    expect(start.attributes("disabled")).toBeDefined();

    await wrapper.get('[data-testid="import-mode-overwrite"]').setValue(true);

    expect(start.attributes("disabled")).toBeUndefined();
  });

  it("warns that all current data will be replaced before importing", async () => {
    await chooseOverwriteAndImport();

    expect(inBody("import-overwrite-dialog")?.textContent).toContain("All current data will be replaced");
    expect(profileIds()).toEqual(["old"]);
  });

  it("replaces the data after the user confirms", async () => {
    await chooseOverwriteAndImport();
    inBody("import-overwrite-confirm")!.click();
    await flushPromises();

    expect(profileIds()).toEqual(["p1"]);
    expect(wrapper.find('[data-testid="import-success"]').exists()).toBe(true);
  });

  it("keeps the data when the user cancels", async () => {
    await chooseOverwriteAndImport();
    inBody("import-overwrite-cancel")!.click();
    await flushPromises();

    expect(profileIds()).toEqual(["old"]);
    expect(wrapper.find('[data-testid="import-success"]').exists()).toBe(false);
  });

  // US62
  it("asks which item to keep only when Merge is chosen", async () => {
    await pickFile(exportText());

    expect(wrapper.find('[data-testid="import-conflict"]').exists()).toBe(false);

    await wrapper.get('[data-testid="import-mode-merge"]').setValue(true);

    const keep = wrapper.get('[data-testid="import-conflict-keep-existing"]').element as HTMLInputElement;

    expect(wrapper.find('[data-testid="import-conflict"]').exists()).toBe(true);
    expect(keep.checked).toBe(true);
  });

  it("merges without asking for confirmation and shows what was added", async () => {
    await chooseMergeAndImport(exportText());

    expect(inBody("import-overwrite-dialog")).toBeNull();
    expect(profileIds()).toEqual(["old", "p1"]);
    expect(wrapper.get('[data-testid="import-summary"]').text()).toContain("5 added, 1 skipped, 0 updated");
    expect(wrapper.get('[data-testid="import-summary-products"]').text()).toContain("1 added");
  });

  it("keeps the existing item by default", async () => {
    await chooseMergeAndImport(fileWithSameProfile());

    expect(useProfileStore().profiles[0]?.name).toBe("Old home");
    expect(wrapper.get('[data-testid="import-summary-profiles"]').text()).toContain("1 skipped");
  });

  it("uses the imported item when the user chooses it", async () => {
    await chooseMergeAndImport(fileWithSameProfile(), true);

    expect(useProfileStore().profiles[0]?.name).toBe("From file");
    expect(wrapper.get('[data-testid="import-summary-profiles"]').text()).toContain("1 updated");
  });
});
