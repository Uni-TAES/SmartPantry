<script
  setup
  lang="ts"
>
import { computed, ref, watch } from 'vue'

import { fromDateInput, toDateInput } from '@/lib/expiration'
import {
  productSchema,
  type CreateProductData,
  type Product,
} from '@/schemas/product'
import { usePantryStore } from '@/stores/pantry'

export interface ProductFormInitialValues {
  name: string
  storage: string
  quantity: string
  measurementUnit: string
  expirationDate: string
}

const props = withDefaults(
  defineProps<{
    product?: Product | null
    initialValues?: Partial<ProductFormInitialValues>
    showTrigger?: boolean
  }>(),
  {
    product: null,
    initialValues: () => ({}),
    showTrigger: true,
  },
)

const emit = defineEmits<{
  success: []
  close: []
}>()

const open = defineModel<boolean>('open', { default: false })

const pantryStore = usePantryStore()
const isEdit = computed(() => Boolean(props.product))

const createEmptyForm = (): ProductFormInitialValues => ({
  name: '',
  storage: '',
  quantity: '',
  measurementUnit: '',
  expirationDate: '',
})

type FormErrors = Partial<Record<keyof CreateProductData, string>>

const form = ref<ProductFormInitialValues>(createEmptyForm())
const errors = ref<FormErrors>({})

function populateForm() {
  if (props.product) {
    form.value = {
      name: props.product.name,
      storage: props.product.storage,
      quantity: String(props.product.quantity),
      measurementUnit: props.product.measurementUnit,
      expirationDate: toDateInput(props.product.expirationDate),
    }
  } else {
    form.value = {
      ...createEmptyForm(),
      ...props.initialValues,
    }
  }

  errors.value = {}
}

function resetForm() {
  form.value = createEmptyForm()
  errors.value = {}
}

function closeModal() {
  open.value = false
  emit('close')
}

function clearError(field: keyof CreateProductData) {
  delete errors.value[field]
}

function handleSubmit() {
  const result = productSchema.safeParse({
    name: form.value.name,
    storage: form.value.storage,
    quantity: form.value.quantity,
    imageUrl: null,
    measurementUnit: form.value.measurementUnit,
    expirationDate: fromDateInput(form.value.expirationDate),
  })

  if (!result.success) {
    errors.value = {}

    for (const issue of result.error.issues) {
      const field = issue.path[0] as keyof CreateProductData

      if (!errors.value[field]) {
        errors.value[field] = issue.message
      }
    }

    return
  }

  if (props.product) {
    pantryStore.updateProduct(props.product.id, result.data)
  } else {
    pantryStore.addProduct(result.data)
  }

  emit('success')
  open.value = false
}

watch(
  open,
  (isOpen) => {
    if (isOpen) {
      populateForm()
    } else {
      resetForm()
    }
  },
  { immediate: true },
)

watch(
  () => props.product,
  (product) => {
    if (!product) return

    if (open.value) {
      populateForm()
    } else {
      open.value = true
    }
  },
  { immediate: true },
)
</script>

<template>
  <div>
    <button v-if="showTrigger && !isEdit" type="button" class="btn-primary" @click="open = true">
      <slot name="trigger">
        + Add Product
      </slot>
    </button>

    <div v-if="open" class="modal-overlay" data-testid="product-form-dialog" @click.self="closeModal">
      <div class="modal">
        <header class="modal-header">
          <h2>{{ isEdit ? 'Edit Product' : 'Add Product' }}</h2>

          <button type="button" class="close-btn" aria-label="Close modal" @click="closeModal">
            ×
          </button>
        </header>

        <form class="modal-body" novalidate @submit.prevent="handleSubmit">
          <div class="field">
            <label for="product-name">Name *</label>
            <input id="product-name" v-model="form.name" type="text" placeholder="e.g. Milk"
              :class="{ 'input-error': errors.name }" :aria-invalid="!!errors.name" data-testid="product-name"
              @input="clearError('name')" />
            <span v-if="errors.name" class="error-message">
              {{ errors.name }}
            </span>
          </div>

          <div class="field">
            <label for="product-storage">Storage *</label>
            <input id="product-storage" v-model="form.storage" type="text" placeholder="e.g. Fridge"
              :class="{ 'input-error': errors.storage }" :aria-invalid="!!errors.storage" data-testid="product-storage"
              @input="clearError('storage')" />
            <span v-if="errors.storage" class="error-message">
              {{ errors.storage }}
            </span>
          </div>

          <div class="field-row">
            <div class="field">
              <label for="product-quantity">Quantity *</label>
              <input id="product-quantity" v-model="form.quantity" type="text" placeholder="e.g. 2"
                :class="{ 'input-error': errors.quantity }" :aria-invalid="!!errors.quantity"
                data-testid="product-quantity" @input="clearError('quantity')" />
              <span v-if="errors.quantity" class="error-message">
                {{ errors.quantity }}
              </span>
            </div>

            <div class="field">
              <label for="product-unit">Unit *</label>
              <input id="product-unit" v-model="form.measurementUnit" type="text" placeholder="e.g. liters"
                :class="{ 'input-error': errors.measurementUnit }" :aria-invalid="!!errors.measurementUnit"
                data-testid="product-unit" @input="clearError('measurementUnit')" />
              <span v-if="errors.measurementUnit" class="error-message">
                {{ errors.measurementUnit }}
              </span>
            </div>
          </div>

          <div class="field">
            <label for="product-expiration">Expiration Date</label>
            <input id="product-expiration" v-model="form.expirationDate" type="date" data-testid="product-expiration" />
          </div>

          <div class="modal-footer">
            <button type="button" class="btn-secondary" @click="closeModal">
              Cancel
            </button>

            <button type="submit" class="btn-primary" data-testid="product-form-submit">
              {{ isEdit ? 'Save Changes' : 'Add Product' }}
            </button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>