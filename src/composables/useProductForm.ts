import { computed, reactive, ref } from "vue";
import { usePantryStore } from "@/stores/pantry";
import { quantitySchema } from "@/schemas/product";

export interface ProductFormValues {
  name: string;
  storage: string;
  quantity: string;
  measurementUnit: string;
  expirationDate: string;
}

const createInitialForm = (): ProductFormValues => ({
  name: "",
  storage: "",
  quantity: "",
  measurementUnit: "",
  expirationDate: "",
});

export function useProductForm() {
  const pantryStore = usePantryStore();

  const form = reactive<ProductFormValues>(createInitialForm());
  const errors = reactive<Partial<Record<keyof ProductFormValues, string>>>({});
  const isSubmitting = ref(false);

  const isValid = computed(
    () =>
      form.name.trim().length > 0 &&
      form.storage.trim().length > 0 &&
      form.quantity.trim().length > 0 &&
      form.measurementUnit.trim().length > 0,
  );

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
        expirationDate: form.expirationDate
          ? new Date(`${form.expirationDate}T00:00:00`)
          : null,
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
    validate,
    reset,
    submit,
  };
}
