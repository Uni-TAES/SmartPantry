<script setup lang="ts">
import { ref } from "vue";
import { usePantryStore } from "@/stores/pantry";
import type { Product } from "@/stores/pantry";
import AddProductModal from "./AddProductModal.vue";

const pantryStore = usePantryStore();

const productToDelete = ref<Product | null>(null);

const productToEdit = ref<Product | null>(null);

function requestDelete(product: Product) {
  productToDelete.value = product;
}

function cancelDelete() {
  productToDelete.value = null;
}

function confirmDelete() {
  if (!productToDelete.value) return;

  pantryStore.deleteProduct(productToDelete.value.id);
  productToDelete.value = null;
}

function formatDate(date: Date | null) {
  return date ? date.toLocaleDateString() : "No expiration date";
}
</script>

<template>
  <section aria-labelledby="pantry-heading">
    <h2 id="pantry-heading">Pantry items</h2>

    <p v-if="pantryStore.products.length === 0">No pantry items yet.</p>

    <ul v-else class="product-list">
      <li
        v-for="product in pantryStore.products"
        :key="product.id"
        class="product-item"
      >
        <div>
          <strong>{{ product.name }}</strong>
          <p>
            {{ product.storage }} · {{ product.quantity }}
            {{ product.measurementUnit }}
          </p>
          <p>Expires: {{ formatDate(product.expirationDate) }}</p>
        </div>

        <div class="item-actions">
          <button
            type="button"
            class="btn-secondary"
            :aria-label="`Edit ${product.name}`"
            @click="productToEdit = product"
          >
            Edit
          </button>
          <button
            type="button"
            class="btn-danger"
            :aria-label="`Remove ${product.name}`"
            @click="requestDelete(product)"
          >
            Remove
          </button>
        </div>
      </li>
    </ul>

    <div v-if="productToDelete" class="dialog-overlay" @click.self="cancelDelete">
      <div
        class="dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="delete-title"
      >
        <h3 id="delete-title">Remove product</h3>

        <p>
          Are you sure you want to remove
          <strong>{{ productToDelete.name }}</strong> from your pantry?
        </p>

        <div class="dialog-actions">
          <button type="button" class="btn-secondary" @click="cancelDelete">
            Cancel
          </button>
          <button type="button" class="btn-danger" @click="confirmDelete">
            Confirm
          </button>
        </div>
      </div>
    </div>
    <AddProductModal
  v-if="productToEdit"
  :key="productToEdit.id"
  :product="productToEdit"
  @close="productToEdit = null"
/>
  </section>
</template>

<style scoped>
.product-list {
  padding: 0;
  list-style: none;
  display: grid;
  gap: 0.75rem;
}

.item-actions {
  display: flex;
  gap: 0.5rem;
}


.product-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 1rem;
  padding: 0.75rem 1rem;
  border: 1px solid #e5e7eb;
  border-radius: 8px;
}

.product-item p {
  margin: 0.2rem 0 0;
  font-size: 0.9rem;
  color: #4b5563;
}

.btn-danger,
.btn-secondary {
  border: none;
  padding: 0.6rem 1rem;
  border-radius: 6px;
  cursor: pointer;
  font-size: 1rem;
  min-height: 42px;
}

.btn-danger {
  background: #dc2626;
  color: white;
}

.btn-danger:hover {
  background: #b91c1c;
}

.btn-secondary {
  background: #e5e7eb;
  color: #374151;
}

.dialog-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 1rem;
  z-index: 60;
}

.dialog {
  background: white;
  border-radius: 12px;
  width: 100%;
  max-width: 400px;
  padding: 1.5rem;
}

.dialog h3 {
  margin-top: 0;
}

.dialog-actions {
  display: flex;
  justify-content: flex-end;
  gap: 0.75rem;
  margin-top: 1rem;
}
</style>