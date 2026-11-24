
import { defineComponent, h } from "vue";
import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";

import HouseholdProfileForm from "../HouseholdProfileForm.vue";
import type { HouseholdProfileFormValues } from "@/types/household";

const createForm = (): HouseholdProfileFormValues => ({
  name: "My Household",
  servingCount: 4,
  dietaryLifestyle: "None",
  allergies: [],
  noAllergies: false,
  excludedIngredients: [],
  noExcludedIngredients: false,
});

// Lightweight stub that preserves nested component content.
const SlotStub = defineComponent({
  setup(_, { attrs, slots }) {
    return () => h("div", attrs, slots.default?.());
  },
});

// Simulates the shadcn Switch component.
const SwitchStub = defineComponent({
  name: "Switch",
  props: {
    modelValue: {
      type: Boolean,
      default: false,
    },
    disabled: {
      type: Boolean,
      default: false,
    },
    id: {
      type: String,
      default: undefined,
    },
  },
  emits: ["update:modelValue"],
  setup(props, { attrs, emit }) {
    return () =>
      h(
        "button",
        {
          ...attrs,
          id: props.id,
          type: "button",
          role: "switch",
          "aria-checked": String(props.modelValue),
          disabled: props.disabled,
          onClick: () => {
            if (!props.disabled) {
              emit("update:modelValue", !props.modelValue);
            }
          },
        },
      );
  },
});

// Simulates the shadcn Button component.
const ButtonStub = defineComponent({
  name: "Button",
  props: {
    type: {
      type: String,
      default: "button",
    },
    disabled: {
      type: Boolean,
      default: false,
    },
  },
  setup(props, { attrs, slots }) {
    return () =>
      h(
        "button",
        {
          ...attrs,
          type: props.type,
          disabled: props.disabled,
        },
        slots.default?.(),
      );
  },
});

function mountForm(props: Record<string, unknown> = {}) {
  return mount(HouseholdProfileForm, {
    props: {
      modelValue: createForm(),
      ...props,
    },
    global: {
      stubs: {
        Card: SlotStub,
        CardContent: SlotStub,
        CardHeader: SlotStub,
        CardTitle: SlotStub,
        CardDescription: SlotStub,
        Select: SlotStub,
        SelectContent: SlotStub,
        SelectItem: SlotStub,
        SelectTrigger: SlotStub,
        SelectValue: SlotStub,
        Input: SlotStub,
        Label: SlotStub,
        Separator: SlotStub,
        TagInput: SlotStub,
        Switch: SwitchStub,
        Button: ButtonStub,
      },
    },
  });
}

describe("HouseholdProfileForm", () => {
  describe("Rendering", () => {
    it("renders the profile form", () => {
      const wrapper = mountForm();

      expect(wrapper.find("form").exists()).toBe(true);
    });

    it("renders the default title", () => {
      const wrapper = mountForm();

      expect(wrapper.text()).toContain("Household details");
    });

    it("renders a custom title", () => {
      const wrapper = mountForm({
        title: "Create household",
      });

      expect(wrapper.text()).toContain("Create household");
    });

    it("renders the default description", () => {
      const wrapper = mountForm();

      expect(wrapper.text()).toContain(
        "Manage your household information and food preferences.",
      );
    });

    it("renders a custom description", () => {
      const wrapper = mountForm({
        description: "Configure your household.",
      });

      expect(wrapper.text()).toContain(
        "Configure your household.",
      );
    });

    it("renders the default submit label", () => {
      const wrapper = mountForm();

      expect(wrapper.text()).toContain("Save changes");
    });

    it("renders a custom submit label", () => {
      const wrapper = mountForm({
        submitLabel: "Create profile",
      });

      expect(wrapper.text()).toContain("Create profile");
    });

    it("renders the cancel button by default", () => {
      const wrapper = mountForm();

      expect(wrapper.text()).toContain("Cancel");
    });

    it("does not render the cancel button when showCancel is false", () => {
      const wrapper = mountForm({
        showCancel: false,
      });

      expect(wrapper.text()).not.toContain("Cancel");
    });

    it("renders the supplied test ID", () => {
      const wrapper = mountForm({
        testId: "household-form",
      });

      expect(
        wrapper.find('[data-testid="household-form"]').exists() ||
        wrapper.find('[data-testId="household-form"]').exists(),
      ).toBe(true);
    });
  });

  describe("Active profile switch visibility", () => {
    it("does not render the switch by default", () => {
      const wrapper = mountForm();

      expect(wrapper.find('[role="switch"]').exists()).toBe(false);
    });

    it("does not render the switch when allowAutoActive is false", () => {
      const wrapper = mountForm({
        allowAutoActive: false,
      });

      expect(wrapper.find('[role="switch"]').exists()).toBe(false);
    });

    it("renders the switch when allowAutoActive is true", () => {
      const wrapper = mountForm({
        allowAutoActive: true,
      });

      expect(wrapper.find('[role="switch"]').exists()).toBe(true);
    });

    it("renders the active profile label", () => {
      const wrapper = mountForm({
        allowAutoActive: true,
      });

      expect(wrapper.text()).toContain("Set as active profile");
    });

    it("renders the active profile description", () => {
      const wrapper = mountForm({
        allowAutoActive: true,
      });

      expect(wrapper.text()).toContain(
        "Automatically switch to this profile after creation.",
      );
    });

    it("does not render the switch even when isActive is true if allowAutoActive is false", () => {
      const wrapper = mountForm({
        allowAutoActive: false,
        isActive: true,
      });

      expect(wrapper.find('[role="switch"]').exists()).toBe(false);
    });
  });

  describe("Active profile switch state", () => {
    it("renders the switch as unchecked by default", () => {
      const wrapper = mountForm({
        allowAutoActive: true,
      });

      expect(
        wrapper.get('[role="switch"]').attributes("aria-checked"),
      ).toBe("false");
    });

    it("renders the switch as unchecked when isActive is false", () => {
      const wrapper = mountForm({
        allowAutoActive: true,
        isActive: false,
      });

      expect(
        wrapper.get('[role="switch"]').attributes("aria-checked"),
      ).toBe("false");
    });

    it("renders the switch as checked when isActive is true", () => {
      const wrapper = mountForm({
        allowAutoActive: true,
        isActive: true,
      });

      expect(
        wrapper.get('[role="switch"]').attributes("aria-checked"),
      ).toBe("true");
    });

    it("reflects changes to the isActive prop", async () => {
      const wrapper = mountForm({
        allowAutoActive: true,
        isActive: false,
      });

      await wrapper.setProps({
        isActive: true,
      });

      expect(
        wrapper.get('[role="switch"]').attributes("aria-checked"),
      ).toBe("true");
    });

    it("reflects changes when isActive becomes false", async () => {
      const wrapper = mountForm({
        allowAutoActive: true,
        isActive: true,
      });

      await wrapper.setProps({
        isActive: false,
      });

      expect(
        wrapper.get('[role="switch"]').attributes("aria-checked"),
      ).toBe("false");
    });
  });

  describe("Active profile switch events", () => {
    it("emits setActive with true when enabling the switch", async () => {
      const wrapper = mountForm({
        allowAutoActive: true,
        isActive: false,
      });

      await wrapper.get('[role="switch"]').trigger("click");

      expect(wrapper.emitted("setActive")).toEqual([[true]]);
    });

    it("emits setActive with false when disabling the switch", async () => {
      const wrapper = mountForm({
        allowAutoActive: true,
        isActive: true,
      });

      await wrapper.get('[role="switch"]').trigger("click");

      expect(wrapper.emitted("setActive")).toEqual([[false]]);
    });

    it("emits setActive only once per interaction", async () => {
      const wrapper = mountForm({
        allowAutoActive: true,
      });

      await wrapper.get('[role="switch"]').trigger("click");

      expect(wrapper.emitted("setActive")).toHaveLength(1);
    });

    it("does not emit setActive when the switch is not interacted with", () => {
      const wrapper = mountForm({
        allowAutoActive: true,
      });

      expect(wrapper.emitted("setActive")).toBeUndefined();
    });

    it("does not emit setActive when the switch is hidden", () => {
      const wrapper = mountForm({
        allowAutoActive: false,
      });

      expect(wrapper.emitted("setActive")).toBeUndefined();
    });

    it("emits true when switching from inactive to active", async () => {
      const wrapper = mountForm({
        allowAutoActive: true,
        isActive: false,
      });

      await wrapper.get('[role="switch"]').trigger("click");

      expect(wrapper.emitted("setActive")?.[0]).toEqual([true]);
    });

    it("emits false when switching from active to inactive", async () => {
      const wrapper = mountForm({
        allowAutoActive: true,
        isActive: true,
      });

      await wrapper.get('[role="switch"]').trigger("click");

      expect(wrapper.emitted("setActive")?.[0]).toEqual([false]);
    });

    it("does not directly mutate the isActive prop", async () => {
      const wrapper = mountForm({
        allowAutoActive: true,
        isActive: false,
      });

      await wrapper.get('[role="switch"]').trigger("click");

      expect(wrapper.props("isActive")).toBe(false);
      expect(
        wrapper.get('[role="switch"]').attributes("aria-checked"),
      ).toBe("false");
    });

    it("updates its visual state when the parent updates isActive after an event", async () => {
      const wrapper = mountForm({
        allowAutoActive: true,
        isActive: false,
      });

      await wrapper.get('[role="switch"]').trigger("click");

      await wrapper.setProps({
        isActive: true,
      });

      expect(
        wrapper.get('[role="switch"]').attributes("aria-checked"),
      ).toBe("true");
    });

    it("does not emit submit when toggling the switch", async () => {
      const wrapper = mountForm({
        allowAutoActive: true,
      });

      await wrapper.get('[role="switch"]').trigger("click");

      expect(wrapper.emitted("submit")).toBeUndefined();
    });
  });

  describe("Active profile switch submitting state", () => {
    it("does not disable the switch when submitting is false", () => {
      const wrapper = mountForm({
        allowAutoActive: true,
        submitting: false,
      });

      expect(
        wrapper.get('[role="switch"]').attributes("disabled"),
      ).toBeUndefined();
    });

    it("disables the switch when submitting is true", () => {
      const wrapper = mountForm({
        allowAutoActive: true,
        submitting: true,
      });

      expect(
        wrapper.get('[role="switch"]').attributes("disabled"),
      ).toBeDefined();
    });

    it("does not emit setActive when clicking a disabled switch", async () => {
      const wrapper = mountForm({
        allowAutoActive: true,
        submitting: true,
      });

      await wrapper.get('[role="switch"]').trigger("click");

      expect(wrapper.emitted("setActive")).toBeUndefined();
    });

    it("keeps the selected state when submitting", () => {
      const wrapper = mountForm({
        allowAutoActive: true,
        isActive: true,
        submitting: true,
      });

      expect(
        wrapper.get('[role="switch"]').attributes("aria-checked"),
      ).toBe("true");

      expect(
        wrapper.get('[role="switch"]').attributes("disabled"),
      ).toBeDefined();
    });
  });

  describe("Form submission", () => {
    it("emits submit when the form is submitted", async () => {
      const wrapper = mountForm();

      await wrapper.get("form").trigger("submit");

      expect(wrapper.emitted("submit")).toHaveLength(1);
    });

    it("does not emit submit more than once per submission", async () => {
      const wrapper = mountForm();

      await wrapper.get("form").trigger("submit");

      expect(wrapper.emitted("submit")).toHaveLength(1);
    });

    it("disables the submit button when submitting", () => {
      const wrapper = mountForm({
        submitting: true,
      });

      expect(
        wrapper.get('button[type="submit"]').attributes("disabled"),
      ).toBeDefined();
    });

    it("enables the submit button when not submitting", () => {
      const wrapper = mountForm({
        submitting: false,
      });

      expect(
        wrapper.get('button[type="submit"]').attributes("disabled"),
      ).toBeUndefined();
    });

    it("renders Saving... while submitting", () => {
      const wrapper = mountForm({
        submitting: true,
      });

      expect(
        wrapper.get('button[type="submit"]').text(),
      ).toBe("Saving...");
    });

    it("renders the submit label when not submitting", () => {
      const wrapper = mountForm({
        submitting: false,
        submitLabel: "Create profile",
      });

      expect(
        wrapper.get('button[type="submit"]').text(),
      ).toBe("Create profile");
    });

    it("does not submit when clicking the active profile switch", async () => {
      const wrapper = mountForm({
        allowAutoActive: true,
      });

      await wrapper.get('[role="switch"]').trigger("click");

      expect(wrapper.emitted("submit")).toBeUndefined();
    });
  });

  describe("Cancel behaviour", () => {
    it("emits cancel when clicking the cancel button", async () => {
      const wrapper = mountForm();

      await wrapper.get("button").trigger("click");

      expect(wrapper.emitted("cancel")).toHaveLength(1);
    });

    it("does not emit cancel when showCancel is false", async () => {
      const wrapper = mountForm({
        showCancel: false,
      });

      expect(wrapper.text()).not.toContain("Cancel");
      expect(wrapper.emitted("cancel")).toBeUndefined();
    });

    it("disables the cancel button when submitting", () => {
      const wrapper = mountForm({
        submitting: true,
      });

      const cancelButton = wrapper
        .findAll("button")
        .find((button) => button.text() === "Cancel");

      expect(cancelButton?.attributes("disabled")).toBeDefined();
    });
  });

  describe("Error handling", () => {
    it("does not render an error message by default", () => {
      const wrapper = mountForm();

      expect(wrapper.find('[role="alert"]').exists()).toBe(false);
    });

    it("renders the supplied error message", () => {
      const wrapper = mountForm({
        errorMessage: "Profile name is required.",
      });

      expect(wrapper.get('[role="alert"]').text()).toBe(
        "Profile name is required.",
      );
    });

    it("renders the error message with alert semantics", () => {
      const wrapper = mountForm({
        errorMessage: "Invalid profile.",
      });

      expect(
        wrapper.get('[role="alert"]').attributes("role"),
      ).toBe("alert");
    });
  });

  describe("Component props", () => {
    it("uses false as the default value for allowAutoActive", () => {
      const wrapper = mountForm();

      expect(wrapper.props("allowAutoActive")).toBe(false);
    });

    it("uses false as the default value for submitting", () => {
      const wrapper = mountForm();

      expect(wrapper.props("submitting")).toBe(false);
    });

    it("uses true as the default value for showCancel", () => {
      const wrapper = mountForm();

      expect(wrapper.props("showCancel")).toBe(true);
    });

    it("uses false as the default value for isActive", () => {
      const wrapper = mountForm();

      expect(wrapper.props("isActive")).toBe(false);
    });
  });
});
