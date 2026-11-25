import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { mount, flushPromises } from "@vue/test-utils";
import { defineComponent, h } from "vue";

import NewProfile from "../CreateProfile.vue";

const {
  createProfile,
  routerPush,
  routerBack,
  setAppBar,
  resetAppBar,
} = vi.hoisted(() => ({
  createProfile: vi.fn<() => void>(),
  routerPush: vi.fn<() => void>(),
  routerBack: vi.fn<() => void>(),
  setAppBar: vi.fn<() => void>(),
  resetAppBar: vi.fn<() => void>(),
}));

vi.mock("vue-router", () => ({
  useRouter: () => ({
    push: routerPush,
    back: routerBack,
  }),
}));

vi.mock("@/stores/profile", () => ({
  useProfileStore: () => ({
    createProfile,
  }),
}));

vi.mock("@/composables/useAppBar", () => ({
  useAppBar: () => ({
    setAppBar,
    resetAppBar,
  }),
}));

const HouseholdProfileFormStub = defineComponent({
  name: "HouseholdProfileForm",
  props: {
    modelValue: {
      type: Object,
      required: true,
    },
    title: String,
    description: String,
    submitLabel: String,
    errorMessage: String,
    allowAutoActive: Boolean,
    isActive: Boolean,
  },
  emits: ["submit", "cancel", "setActive"],
  setup(_, { emit }) {
    return () =>
      h("div", { "data-testid": "household-profile-form" }, [
        h(
          "button",
          {
            "data-testid": "set-active-on",
            onClick: () => emit("setActive", true),
          },
          "Set active",
        ),
        h(
          "button",
          {
            "data-testid": "set-active-off",
            onClick: () => emit("setActive", false),
          },
          "Do not set active",
        ),
        h(
          "button",
          {
            "data-testid": "submit",
            onClick: () => emit("submit"),
          },
          "Submit",
        ),
        h(
          "button",
          {
            "data-testid": "cancel",
            onClick: () => emit("cancel"),
          },
          "Cancel",
        ),
        h(
          "p",
          { "data-testid": "error-message" },
          _.errorMessage ?? "",
        ),
      ]);
  },
});

function mountPage() {
  return mount(NewProfile, {
    global: {
      stubs: {
        HouseholdProfileForm: HouseholdProfileFormStub,
        Button: true,
      },
    },
  });
}

describe("NewProfile", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    createProfile.mockReturnValue({});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe("rendering", () => {
    it("renders the household profile form", () => {
      const wrapper = mountPage();

      expect(
        wrapper.find('[data-testid="household-profile-form"]').exists(),
      ).toBe(true);
    });

    it("configures the form to allow setting the new profile as active", () => {
      const wrapper = mountPage();
      const form = wrapper.findComponent(HouseholdProfileFormStub);

      expect(form.props("allowAutoActive")).toBe(true);
    });

    it("initially keeps the active profile switch disabled", () => {
      const wrapper = mountPage();
      const form = wrapper.findComponent(HouseholdProfileFormStub);

      expect(form.props("isActive")).toBe(false);
    });

    it("passes the expected form details", () => {
      const wrapper = mountPage();
      const form = wrapper.findComponent(HouseholdProfileFormStub);

      expect(form.props("title")).toBe("Household details");
      expect(form.props("description")).toBe(
        "Set up your household information and food preferences.",
      );
      expect(form.props("submitLabel")).toBe("Create profile");
    });
  });

  describe("active profile selection", () => {
    it("sets the new profile as active when the switch is enabled", async () => {
      const wrapper = mountPage();
      const form = wrapper.findComponent(HouseholdProfileFormStub);

      await wrapper.get('[data-testid="set-active-on"]').trigger("click");

      expect(form.props("isActive")).toBe(true);
    });

    it("does not set the new profile as active when the switch is disabled", async () => {
      const wrapper = mountPage();
      const form = wrapper.findComponent(HouseholdProfileFormStub);

      await wrapper.get('[data-testid="set-active-on"]').trigger("click");
      await wrapper.get('[data-testid="set-active-off"]').trigger("click");

      expect(form.props("isActive")).toBe(false);
    });

    it("passes isDefault as false when the switch is disabled", async () => {
      const wrapper = mountPage();

      await wrapper.get('[data-testid="submit"]').trigger("click");

      expect(createProfile).toHaveBeenCalledWith(
        expect.objectContaining({
          isDefault: false,
        }),
      );
    });

    it("passes isDefault as true when the switch is enabled", async () => {
      const wrapper = mountPage();

      await wrapper.get('[data-testid="set-active-on"]').trigger("click");
      await wrapper.get('[data-testid="submit"]').trigger("click");

      expect(createProfile).toHaveBeenCalledWith(
        expect.objectContaining({
          isDefault: true,
        }),
      );
    });

    it("uses the latest switch value when creating the profile", async () => {
      const wrapper = mountPage();

      await wrapper.get('[data-testid="set-active-on"]').trigger("click");
      await wrapper.get('[data-testid="set-active-off"]').trigger("click");
      await wrapper.get('[data-testid="submit"]').trigger("click");

      expect(createProfile).toHaveBeenCalledWith(
        expect.objectContaining({
          isDefault: false,
        }),
      );
    });
  });

  describe("profile creation", () => {
    it("creates a profile with the default form values", async () => {
      const wrapper = mountPage();

      await wrapper.get('[data-testid="submit"]').trigger("click");

      expect(createProfile).toHaveBeenCalledWith({
        name: "",
        servingCount: 4,
        dietaryLifestyle: "None",
        allergies: [],
        noAllergies: false,
        excludedIngredients: [],
        noExcludedIngredients: false,
        isDefault: false,
      });
    });

    it("trims the profile name before creating it", async () => {
      const wrapper = mountPage();
      const form = wrapper.findComponent(HouseholdProfileFormStub);

      await form.vm.$emit("update:modelValue", {
        ...form.props("modelValue"),
        name: "  Weekend Household  ",
      });

      await wrapper.get('[data-testid="submit"]').trigger("click");

      expect(createProfile).toHaveBeenCalledWith(
        expect.objectContaining({
          name: "Weekend Household",
        }),
      );
    });

    it("copies the form arrays when creating the profile", async () => {
      const wrapper = mountPage();
      const form = wrapper.findComponent(HouseholdProfileFormStub);

      const allergies = ["Peanuts"];
      const excludedIngredients = ["Mushrooms"];

      await form.vm.$emit("update:modelValue", {
        ...form.props("modelValue"),
        allergies,
        excludedIngredients,
      });

      await wrapper.get('[data-testid="submit"]').trigger("click");

      const submittedProfile = createProfile.mock.calls[0][0];

      expect(submittedProfile.allergies).toEqual(["Peanuts"]);
      expect(submittedProfile.excludedIngredients).toEqual([
        "Mushrooms",
      ]);
      expect(submittedProfile.allergies).not.toBe(allergies);
      expect(submittedProfile.excludedIngredients).not.toBe(
        excludedIngredients,
      );
    });

    it("redirects to the profiles page after successful creation", async () => {
      const wrapper = mountPage();

      await wrapper.get('[data-testid="submit"]').trigger("click");
      await flushPromises();

      expect(routerPush).toHaveBeenCalledWith("/profiles");
    });

    it("does not redirect when profile creation fails", async () => {
      createProfile.mockImplementation(() => {
        throw new Error("Profile name is required.");
      });

      const wrapper = mountPage();

      await wrapper.get('[data-testid="submit"]').trigger("click");
      await flushPromises();

      expect(routerPush).not.toHaveBeenCalled();
    });
  });

  describe("error handling", () => {
    it("displays the error returned by the store", async () => {
      createProfile.mockImplementation(() => {
        throw new Error("Profile name is required.");
      });

      const wrapper = mountPage();

      await wrapper.get('[data-testid="submit"]').trigger("click");

      expect(wrapper.get('[data-testid="error-message"]').text()).toBe(
        "Profile name is required.",
      );
    });

    it("displays a fallback message for non-Error exceptions", async () => {
      createProfile.mockImplementation(() => {
        throw "Unexpected error";
      });

      const wrapper = mountPage();

      await wrapper.get('[data-testid="submit"]').trigger("click");

      expect(wrapper.get('[data-testid="error-message"]').text()).toBe(
        "Unable to create profile.",
      );
    });

    it("clears the previous error before attempting creation again", async () => {
      createProfile
        .mockImplementationOnce(() => {
          throw new Error("Profile name is required.");
        })
        .mockReturnValueOnce({});

      const wrapper = mountPage();

      await wrapper.get('[data-testid="submit"]').trigger("click");

      expect(wrapper.get('[data-testid="error-message"]').text()).toBe(
        "Profile name is required.",
      );

      await wrapper.get('[data-testid="submit"]').trigger("click");

      expect(wrapper.get('[data-testid="error-message"]').text()).toBe("");
    });
  });

  describe("navigation", () => {
    it("redirects to the profiles page when cancelling", async () => {
      const wrapper = mountPage();

      await wrapper.get('[data-testid="cancel"]').trigger("click");

      expect(routerPush).toHaveBeenCalledWith("/profiles");
    });

    it("uses router.back when the app bar back action is triggered", async () => {
      mountPage();

      expect(setAppBar).toHaveBeenCalledOnce();

      const appBarConfig = setAppBar.mock.calls[0][0];
      const backButton = appBarConfig.left();

      expect(backButton.type).toBeDefined();

      backButton.props.onClick();

      expect(routerBack).toHaveBeenCalledOnce();
    });

    it("resets the app bar when the page is unmounted", () => {
      const wrapper = mountPage();

      wrapper.unmount();

      expect(resetAppBar).toHaveBeenCalledOnce();
    });
  });
});
