<script setup lang="ts">
import { ref } from "vue";
import { usePantryStore } from "@/stores/pantry";

const pantryStore = usePantryStore();

const isModalOpen = ref(false);

const initialForm = () => ({
  name: "",
  storage: "",
  quantity: "",
  measurementUnit: "",
  expirationDate: "",
});

const form = ref(initialForm());

function openModal() {
  isModalOpen.value = true;
}

function closeModal() {
  isModalOpen.value = false;
  form.value = initialForm();
}

function handleSubmit() {
  if (!form.value.name.trim()) return;

  pantryStore.addProduct({
    name: form.value.name.trim(),
    storage: form.value.storage,
    quantity: form.value.quantity,
    measurementUnit: form.value.measurementUnit,
    expirationDate: form.value.expirationDate
      ? new Date(`${form.value.expirationDate}T00:00:00`)
      : null,
  });

  closeModal();
}
</script>

<template>
  <div>
    <!-- Trigger -->
    <button class="btn-primary" @click="openModal">
      <slot name="trigger">+ Add Product</slot>
    </button>

    <!-- Modal -->
    <div v-if="isModalOpen" class="modal-overlay" @click.self="closeModal">
      <div class="modal">
        <header class="modal-header">
          <h2>Add Product</h2>
          <button
            type="button"
            class="close-btn"
            aria-label="Close modal"
            @click="closeModal"
          >
            ×
          </button>
        </header>

        <form @submit.prevent="handleSubmit" class="modal-body">
          <div class="field">
            <label for="product-name">Name *</label>
            <input
              id="product-name"
              v-model="form.name"
              type="text"
              required
              placeholder="e.g. Milk"
            />
          </div>

          <div class="field">
            <label for="product-storage">Storage</label>
            <input
              id="product-storage"
              v-model="form.storage"
              type="text"
              placeholder="e.g. Fridge"
            />
          </div>

          <div class="field-row">
            <div class="field">
              <label for="product-quantity">Quantity</label>
              <input
                id="product-quantity"
                v-model="form.quantity"
                type="text"
                placeholder="e.g. 2"
              />
            </div>

            <div class="field">
              <label for="product-unit">Unit</label>
              <input
                id="product-unit"
                v-model="form.measurementUnit"
                type="text"
                placeholder="e.g. liters"
              />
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

            <button type="submit" class="btn-primary">Add Product</button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>

<style scoped>
.btn-primary {
  background: #2563eb;
  color: white;
  border: none;
  padding: 0.6rem 1.2rem;
  border-radius: 6px;
  cursor: pointer;
  font-size: 1rem;
}

.btn-primary:hover {
  background: #1d4ed8;
}

.btn-secondary {
  background: #e5e7eb;
  color: #374151;
  border: none;
  padding: 0.6rem 1.2rem;
  border-radius: 6px;
  cursor: pointer;
}

.modal-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 50;
}

.modal {
  background: white;
  border-radius: 12px;
  width: 100%;
  max-width: 440px;
  box-shadow: 0 20px 25px -5px rgb(0 0 0 / 0.1);
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 1.25rem 1.5rem;
  border-bottom: 1px solid #e5e7eb;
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
}

.modal-body {
  padding: 1.5rem;
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.field {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
}

.field label {
  font-size: 0.875rem;
  font-weight: 500;
  color: #374151;
}

.field input {
  padding: 0.5rem 0.75rem;
  border: 1px solid #d1d5db;
  border-radius: 6px;
  font-size: 1rem;
}

.field-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 1rem;
}

.modal-footer {
  display: flex;
  justify-content: flex-end;
  gap: 0.75rem;
  margin-top: 0.5rem;
}
</style>
