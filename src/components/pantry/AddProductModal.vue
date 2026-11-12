<script setup lang="ts">
import { usePantryStore } from "@/stores/pantry";
import { productSchema } from "@/schemas/product";
import type { ProductFormData } from "@/schemas/product";
import { ref, computed, watch } from "vue";
import type { Product } from "@/stores/pantry";

const props = defineProps<{
  product?: Product | null; // se existir => modo edição
}>();
const emit = defineEmits<{ (e: "close"): void }>();

const pantryStore = usePantryStore();

const isEdit = computed(() => !!props.product);

function toDateInput(date: Date | null): string {
  if (!date) return "";
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

const isModalOpen = ref(false);

const initialForm = () => ({
  name: "",
  storage: "",
  quantity: "",
  measurementUnit: "",
  expirationDate: "",
});

const form = ref(initialForm());

type FormErrors = Partial<Record<keyof ProductFormData, string>>;

const errors = ref<FormErrors>({});

function openModal() {
  isModalOpen.value = true;
}

function closeModal() {
  isModalOpen.value = false;
  form.value = initialForm();
  errors.value = {};
  emit("close");
}

watch(
  () => props.product,
  (p) => {
    if (!p) return;
    errors.value = {};
    form.value = {
      name: p.name,
      storage: p.storage,
      quantity: p.quantity,
      measurementUnit: p.measurementUnit,
      expirationDate: toDateInput(p.expirationDate),
    };
    isModalOpen.value = true;
  },
  { immediate: true },
);

// Clear an individual error when the user edits its field
function clearError(field: keyof ProductFormData) {
  delete errors.value[field];
}

function handleSubmit() {
  const result = productSchema.safeParse({
    name: form.value.name,
    storage: form.value.storage,
    quantity: form.value.quantity,
    measurementUnit: form.value.measurementUnit,
    expirationDate: form.value.expirationDate
      ? new Date(`${form.value.expirationDate}T00:00:00`)
      : null,
  });

  if (!result.success) {
    errors.value = {};

    for (const issue of result.error.issues) {
      const field = issue.path[0] as keyof ProductFormData;

      if (!errors.value[field]) {
        errors.value[field] = issue.message;
      }
    }

    return;
  }

  if (props.product) {
    pantryStore.updateProduct(props.product.id, result.data);
  } else {
    pantryStore.addProduct(result.data);
  }

  closeModal();
}
</script>

<template>
  <div>
    <!-- Trigger -->
    <button v-if="!isEdit" class="btn-primary" @click="openModal">
      <slot name="trigger">+ Add Product</slot>
    </button>

    <!-- Modal -->
    <div v-if="isModalOpen" class="modal-overlay" @click.self="closeModal">
      <div class="modal">
        <header class="modal-header">
          <h2>{{ isEdit ? "Edit Product" : "Add Product" }}</h2>
          <button
            type="button"
            class="close-btn"
            aria-label="Close modal"
            @click="closeModal"
          >
            ×
          </button>
        </header>

        <form @submit.prevent="handleSubmit" class="modal-body" novalidate>
          <div class="field">
            <label for="product-name">Name *</label>
            <input
              id="product-name"
              v-model="form.name"
              type="text"
              placeholder="e.g. Milk"
              :class="{ 'input-error': errors.name }"
              :aria-invalid="!!errors.name"
              aria-describedby="name-error"
              @input="clearError('name')"
            />
            <span v-if="errors.name" id="name-error" class="error-message">
              {{ errors.name }}
            </span>
          </div>

          <div class="field">
            <label for="product-storage">Storage *</label>
            <input
              id="product-storage"
              v-model="form.storage"
              type="text"
              placeholder="e.g. Fridge"
              :class="{ 'input-error': errors.storage }"
              :aria-invalid="!!errors.storage"
              aria-describedby="storage-error"
              @input="clearError('storage')"
            />
            <span
              v-if="errors.storage"
              id="storage-error"
              class="error-message"
            >
              {{ errors.storage }}
            </span>
          </div>

          <div class="field-row">
            <div class="field">
              <label for="product-quantity">Quantity *</label>
              <input
                id="product-quantity"
                v-model="form.quantity"
                type="text"
                placeholder="e.g. 2"
                :class="{ 'input-error': errors.quantity }"
                :aria-invalid="!!errors.quantity"
                aria-describedby="quantity-error"
                @input="clearError('quantity')"
              />
              <span
                v-if="errors.quantity"
                id="quantity-error"
                class="error-message"
              >
                {{ errors.quantity }}
              </span>
            </div>

            <div class="field">
              <label for="product-unit">Unit *</label>
              <input
                id="product-unit"
                v-model="form.measurementUnit"
                type="text"
                placeholder="e.g. liters"
                :class="{ 'input-error': errors.measurementUnit }"
                :aria-invalid="!!errors.measurementUnit"
                aria-describedby="unit-error"
                @input="clearError('measurementUnit')"
              />
              <span
                v-if="errors.measurementUnit"
                id="unit-error"
                class="error-message"
              >
                {{ errors.measurementUnit }}
              </span>
            </div>
          </div>

          <div class="field">
            <label for="product-expiration">Expiration Date</label>
            <input
              id="product-expiration"
              v-model="form.expirationDate"
              type="date"
            />
          </div>

          <div class="modal-footer">
            <button type="button" class="btn-secondary" @click="closeModal">
              Cancel
            </button>

            <button type="submit" class="btn-primary">
              {{ isEdit ? "Save Changes" : "Add Product" }}
            </button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>

<style scoped>
* {
  box-sizing: border-box;
}

/* Buttons */
.btn-primary,
.btn-secondary {
  border: none;
  padding: 0.65rem 1.2rem;
  border-radius: 6px;
  cursor: pointer;
  font-size: 1rem;
  min-height: 42px;
  transition: background 0.2s ease;
}

.btn-primary {
  background: #2563eb;
  color: white;
}

.btn-primary:hover {
  background: #1d4ed8;
}

.btn-secondary {
  background: #e5e7eb;
  color: #374151;
}

.btn-secondary:hover {
  background: #d1d5db;
}

/* Modal overlay */
.modal-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 1rem;
  z-index: 50;
  overflow-y: auto;
}

/* Modal container */
.modal {
  background: white;
  border-radius: 12px;
  width: 100%;
  max-width: 440px;
  max-height: calc(100dvh - 2rem);
  display: flex;
  flex-direction: column;
  box-shadow: 0 20px 25px -5px rgb(0 0 0 / 0.1);
  overflow: hidden;
}

/* Header */
.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 1rem;
  padding: 1.25rem 1.5rem;
  border-bottom: 1px solid #e5e7eb;
  flex-shrink: 0;
}

.modal-header h2 {
  margin: 0;
  font-size: 1.25rem;
}

.close-btn {
  background: none;
  border: none;
  font-size: 1.5rem;
  cursor: pointer;
  color: #6b7280;
  line-height: 1;
  padding: 0.25rem;
}

/* Form */
.modal-body {
  padding: 1.5rem;
  display: flex;
  flex-direction: column;
  gap: 1rem;
  overflow-y: auto;
  min-height: 0;
}

.field {
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
  min-width: 0;
}

.field label {
  font-size: 0.875rem;
  font-weight: 500;
  color: #374151;
}

.field input {
  width: 100%;
  min-width: 0;
  padding: 0.65rem 0.75rem;
  border: 1px solid #d1d5db;
  border-radius: 6px;
  font-size: 1rem;
  font-family: inherit;
}

.field input:focus {
  outline: 2px solid #2563eb;
  outline-offset: 1px;
  border-color: #2563eb;
}

/* Quantity and unit */
.field-row {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 1rem;
}

/* Footer */
.modal-footer {
  display: flex;
  justify-content: flex-end;
  flex-wrap: wrap;
  gap: 0.75rem;
  margin-top: 0.5rem;
}

/* Mobile */
@media (max-width: 480px) {
  .modal-overlay {
    padding: 0.5rem;
    align-items: center;
  }

  .modal {
    max-height: calc(100dvh - 1rem);
    border-radius: 10px;
  }

  .modal-header {
    padding: 1rem;
  }

  .modal-body {
    padding: 1rem;
    gap: 0.85rem;
  }

  .field-row {
    grid-template-columns: 1fr;
    gap: 0.85rem;
  }

  .modal-footer {
    flex-direction: column-reverse;
  }

  .modal-footer button {
    width: 100%;
  }
}

/* Very small screens */
@media (max-width: 320px) {
  .modal-header h2 {
    font-size: 1.1rem;
  }

  .modal-body {
    padding: 0.85rem;
  }
}

.input-error {
  border-color: #dc2626 !important;
}

.input-error:focus {
  outline-color: #dc2626 !important;
  border-color: #dc2626 !important;
}

.error-message {
  color: #dc2626;
  font-size: 0.8rem;
  margin-top: 0.1rem;
}
</style>
