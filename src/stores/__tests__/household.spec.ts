import { beforeEach, afterEach, describe, expect, it, vi } from "vitest";
import { createPinia, setActivePinia } from "pinia";
import { useHouseholdStore } from "../household";
import { useProfileStore } from "../profile";

vi.mock("../profile", () => ({
  useProfileStore: vi.fn<typeof useProfileStore>(),
}));

const createProfile = vi.fn<
  ReturnType<typeof useProfileStore>["createProfile"]
>();


describe("Household Store", () => {
  let householdStore: ReturnType<typeof useHouseholdStore>;

  beforeEach(() => {
    setActivePinia(createPinia());

    householdStore = useHouseholdStore();

    createProfile.mockReset();

    vi.mocked(useProfileStore).mockReturnValue({
      createProfile,
    } as unknown as ReturnType<typeof useProfileStore>);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe("Initial state", () => {
    it("should initialize with the default household values", () => {
      expect(householdStore.name).toBe("");
      expect(householdStore.servingCount).toBe("4");
      expect(householdStore.dietaryLifestyle).toBe("None");
      expect(householdStore.allergies).toEqual([]);
      expect(householdStore.excludedIngredients).toEqual([]);
      expect(householdStore.errorMessage).toBe("");
    });
  });

  describe("Allergy management", () => {
    it("should add an allergy", () => {
      householdStore.addAllergy("Peanuts");

      expect(householdStore.allergies).toEqual(["Peanuts"]);
    });

    it("should trim whitespace when adding an allergy", () => {
      householdStore.addAllergy("  Peanuts  ");

      expect(householdStore.allergies).toEqual(["Peanuts"]);
    });

    it("should not add an empty allergy", () => {
      householdStore.addAllergy("");
      householdStore.addAllergy("   ");

      expect(householdStore.allergies).toEqual([]);
    });

    it("should not add duplicate allergies", () => {
      householdStore.addAllergy("Peanuts");
      householdStore.addAllergy("Peanuts");

      expect(householdStore.allergies).toEqual(["Peanuts"]);
    });

    it("should clear the error message when adding an allergy", () => {
      householdStore.errorMessage = "Previous error";

      householdStore.addAllergy("Peanuts");

      expect(householdStore.errorMessage).toBe("");
    });

    it("should remove an allergy by index", () => {
      householdStore.addAllergy("Peanuts");
      householdStore.addAllergy("Shellfish");

      householdStore.removeAllergy(0);

      expect(householdStore.allergies).toEqual(["Shellfish"]);
    });
  });

  describe("Excluded ingredient management", () => {
    it("should add an excluded ingredient", () => {
      householdStore.addIngredient("Mushrooms");

      expect(householdStore.excludedIngredients).toEqual(["Mushrooms"]);
    });

    it("should trim whitespace when adding an ingredient", () => {
      householdStore.addIngredient("  Mushrooms  ");

      expect(householdStore.excludedIngredients).toEqual(["Mushrooms"]);
    });

    it("should not add an empty ingredient", () => {
      householdStore.addIngredient("");
      householdStore.addIngredient("   ");

      expect(householdStore.excludedIngredients).toEqual([]);
    });

    it("should not add duplicate ingredients", () => {
      householdStore.addIngredient("Mushrooms");
      householdStore.addIngredient("Mushrooms");

      expect(householdStore.excludedIngredients).toEqual(["Mushrooms"]);
    });

    it("should remove an ingredient by index", () => {
      householdStore.addIngredient("Mushrooms");
      householdStore.addIngredient("Olives");

      householdStore.removeIngredient(0);

      expect(householdStore.excludedIngredients).toEqual(["Olives"]);
    });
  });

  describe("Setup completion", () => {
    it("should prevent setup completion when no allergies are provided", () => {
      const result = householdStore.completeSetup();

      expect(result).toBe(false);
      expect(householdStore.errorMessage).toBe(
        "Please specify your allergies or confirm that you have none.",
      );
      expect(createProfile).not.toHaveBeenCalled();
    });

    it("should create a household profile with the correct data", () => {
      householdStore.servingCount = "2";
      householdStore.dietaryLifestyle = "Vegetarian";

      householdStore.addAllergy("Peanuts");
      householdStore.addAllergy("Shellfish");
      householdStore.addIngredient("Mushrooms");
      householdStore.addIngredient("Olives");

      const result = householdStore.completeSetup();

      expect(result).toBe(true);
      expect(createProfile).toHaveBeenCalledOnce();
      expect(createProfile).toHaveBeenCalledWith({
        name: "My Household",
        servingCount: 2,
        dietaryLifestyle: "Vegetarian",
        allergies: ["Peanuts", "Shellfish"],
        noAllergies: false,
        excludedIngredients: ["Mushrooms", "Olives"],
        noExcludedIngredients: false,
        isDefault: true,
      });
      expect(householdStore.errorMessage).toBe("");
    });

    it("should clear the error message after successful setup", () => {
      householdStore.addAllergy("Peanuts");
      householdStore.setNoExcludedIngredients(true);
      householdStore.errorMessage = "Previous error";

      const result = householdStore.completeSetup();

      expect(result).toBe(true);
      expect(householdStore.errorMessage).toBe("");
    });

    it("should handle profile creation failures", () => {
      const error = new Error("Storage unavailable");

      householdStore.addAllergy("Peanuts");
      householdStore.setNoExcludedIngredients(true);
      createProfile.mockImplementation(() => {
        throw error;
      });

      const consoleError = vi
        .spyOn(console, "error")
        .mockImplementation(() => { });

      const result = householdStore.completeSetup();

      expect(result).toBe(false);
      expect(householdStore.errorMessage).toBe(
        "Unable to save household profile.",
      );
      expect(consoleError).toHaveBeenCalledWith(
        "Failed to create household profile:",
        error,
      );
    });
  });
});
