import { computed, reactive, ref } from "vue";
import { usePantryStore } from "@/stores/pantry";
import { quantitySchema } from "@/schemas/product";
import { fromDateInput } from "@/lib/expiration";

export interface ProductFormValues {
  name: string;
  storage: string;
  quantity: string;
  measurementUnit: string;
  expirationDate: string;
  categoryId: string; // US19
  imageUrl: string | null
}

const createInitialForm = (): ProductFormValues => ({
  name: "",
  storage: "",
  quantity: "",
  measurementUnit: "",
  expirationDate: "",
  categoryId: "", // US19
  imageUrl: ""
});

export function useProductForm() {
  const pantryStore = usePantryStore();

  const form = reactive<ProductFormValues>(createInitialForm());
  const errors = reactive<Partial<Record<keyof ProductFormValues, string>>>({});
  const isSubmitting = ref(false);

  // US19
  const newCategoryName = ref("");
  const categoryError = ref("");

  const isValid = computed(
    () =>
      form.name.trim().length > 0 &&
      form.storage.trim().length > 0 &&
      form.quantity.trim().length > 0 &&
      form.measurementUnit.trim().length > 0,
  );

  // US19: creates the category and selects it, the rest of the form is untouched
  function createCategory() {
    categoryError.value = "";

    try {
      const category = pantryStore.addCategory(newCategoryName.value);
      form.categoryId = category.id;
      form.storage = category.name;
      newCategoryName.value = "";
    } catch (error) {
      categoryError.value =
        error instanceof Error ? error.message : "Unable to create category.";
    }
  }

  function selectCategory(id: string) {
    form.categoryId = id;
    const category = pantryStore.categories.find((category) => category.id === id);
    if (category) form.storage = category.name;
  }

  function validate(): boolean {
    Object.keys(errors).forEach((key) => {
      delete errors[key as keyof ProductFormValues];
    });

    if (!form.name.trim()) {
      errors.name = "Product name is required.";
    }

    if (!form.storage.trim()) {
      errors.storage = "Storage location is required.";
    }

    const quantityResult = quantitySchema.safeParse(form.quantity);

    if (!quantityResult.success) {
      errors.quantity = quantityResult.error.issues[0]?.message;
    }

    if (!form.measurementUnit.trim()) {
      errors.measurementUnit = "Measurement unit is required.";
    }

    return Object.keys(errors).length === 0;
  }

  function reset() {
    Object.assign(form, createInitialForm());


    newCategoryName.value = ""; // US19
    categoryError.value = ""; // US19

    Object.keys(errors).forEach((key) => {
      delete errors[key as keyof ProductFormValues];
    });
  }

  function submit(): boolean {
    if (!validate() || isSubmitting.value) {
      return false;
    }

    isSubmitting.value = true;

    try {
      pantryStore.addProduct({
        name: form.name.trim(),
        storage: form.storage.trim(),
        quantity: form.quantity.trim(),
        measurementUnit: form.measurementUnit.trim(),
        expirationDate: fromDateInput(form.expirationDate),
        categoryId: form.categoryId || undefined, // US19
        imageUrl: form.imageUrl || null,
      });

      reset();
      return true;
    } catch (error) {
      console.error("Failed to add product:", error);
      return false;
    } finally {
      isSubmitting.value = false;
    }
  }

  return {
    form,
    errors,
    isValid,
    isSubmitting,
    newCategoryName, // US19
    categoryError, // US19
    createCategory, // US19
    selectCategory,
    validate,
    reset,
    submit,
  };
}
