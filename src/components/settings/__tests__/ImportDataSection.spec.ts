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
});
