<script
  setup
  lang="ts"
>

import {
  computed,
  getCurrentInstance,
  nextTick,
  onMounted,
  ref,
  watch,
} from 'vue'

import { usePantryStore } from '@/stores/pantry'
import {
  productSchema,
  type CreateProductData,
  type Product,
} from '@/schemas/product'
import { fromDateInput, toDateInput } from '@/lib/expiration'

export interface ProductFormInitialValues {
  name: string
  storage: string
  quantity: string
  measurementUnit: string
  expirationDate: string
}

const props = withDefaults(defineProps<{
  product?: Product | null
  initialValues?: Partial<ProductFormInitialValues>
  showTrigger?: boolean
}>(), {
  product: null,
  initialValues: () => ({}),
  showTrigger: true,
})

const emit = defineEmits<{
  success: []
  close: []
}>()

const open = defineModel<boolean>('open', { default: false })

const instanceId = getCurrentInstance()?.uid ?? 'unknown'
const logPrefix = `[ProductFormDialog #${instanceId}]`

const rootElement = ref<HTMLElement | null>(null)

const pantryStore = usePantryStore()

const isEdit = computed(() => !!props.product)

const initialForm = (): ProductFormInitialValues => ({
  name: '',
  storage: '',
  quantity: '',
  measurementUnit: '',
  expirationDate: '',
})

const form = ref<ProductFormInitialValues>(initialForm())

type FormErrors = Partial<Record<keyof CreateProductData, string>>

const errors = ref<FormErrors>({})

function snapshot<T>(value: T): T {
  return JSON.parse(JSON.stringify(value))
}

function logState(label: string) {
  console.group(`${logPrefix} ${label}`)
  console.log('Open:', open.value)
  console.log('Product prop:', snapshot(props.product))
  console.log('Initial values prop:', snapshot(props.initialValues))
  console.log('Form state:', snapshot(form.value))
  console.log('Is edit:', isEdit.value)
  console.groupEnd()
}

function logDomValues() {
  const inputs = rootElement.value?.querySelectorAll<HTMLInputElement>(
    'input[data-testid]',
  )

  if (!inputs) {
    console.warn(`${logPrefix} No inputs found in DOM`)
    return
  }

  const values = Array.from(inputs).map((input) => ({
    testId: input.dataset.testid,
    value: input.value,
    modelValue: input.getAttribute('value'),
  }))

  console.log(`${logPrefix} Actual DOM input values:`, values)
}

onMounted(() => {
  console.group(`${logPrefix} MOUNTED`)
  console.log('Initial open:', open.value)
  console.log('Initial product:', snapshot(props.product))
  console.log('Initial values:', snapshot(props.initialValues))
  console.log('Initial form:', snapshot(form.value))
  console.groupEnd()

  nextTick(() => {
    logDomValues()
  })
})

// Track incoming initial values
watch(
  () => props.initialValues,
  (newValues, oldValues) => {
    console.group(`${logPrefix} INITIAL VALUES PROP CHANGED`)
    console.log('Previous:', snapshot(oldValues))
    console.log('New:', snapshot(newValues))
    console.log('Current form:', snapshot(form.value))
    console.groupEnd()
  },
  { deep: true, immediate: true },
)

// Track product prop
watch(
  () => props.product,
  (newProduct, oldProduct) => {
    console.group(`${logPrefix} PRODUCT PROP CHANGED`)
    console.log('Previous:', snapshot(oldProduct))
    console.log('New:', snapshot(newProduct))
    console.log('Current open:', open.value)
    console.groupEnd()

    if (newProduct) {
      open.value = true
    }
  },
  { immediate: true },
)

// Track dialog visibility and populate the form
watch(
  open,
  async (isOpen, wasOpen) => {
    console.group(`${logPrefix} OPEN WATCHER`)
    console.log('Previous:', wasOpen)
    console.log('Current:', isOpen)

    if (isOpen) {
      populateForm()
    } else {
      resetForm()
    }

    console.log('Form immediately after watcher:', snapshot(form.value))
    console.groupEnd()

    await nextTick()

    logState('AFTER NEXT TICK')
    logDomValues()
  },
  { immediate: true },
)

// Track every reactive form update
watch(
  form,
  (newForm, oldForm) => {
    console.log(`${logPrefix} FORM STATE CHANGED`, {
      previous: snapshot(oldForm),
      current: snapshot(newForm),
    })
  },
  { deep: true, flush: 'sync' },
)

function populateForm() {
  console.group(`${logPrefix} POPULATE FORM`)

  console.log('Product:', snapshot(props.product))
  console.log('Initial values:', snapshot(props.initialValues))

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
      ...initialForm(),
      ...props.initialValues,
    }
  }

  errors.value = {}

  console.log('Resulting form:', snapshot(form.value))
  console.groupEnd()
}

function resetForm() {
  console.log(`${logPrefix} RESET FORM`)

  form.value = initialForm()
  errors.value = {}
}

function openModal() {
  console.log(`${logPrefix} OPEN MODAL CLICKED`)
  populateForm()
  open.value = true
}

function closeModal() {
  console.log(`${logPrefix} CLOSE MODAL`)

  open.value = false
  resetForm()
  emit('close')
}

function clearError(field: keyof CreateProductData) {
  delete errors.value[field]
}

function handleSubmit() {
  logState('SUBMITTING')

  const result = productSchema.safeParse({
    name: form.value.name,
    storage: form.value.storage,
    quantity: form.value.quantity,
    imageUrl: null,
    measurementUnit: form.value.measurementUnit,
    expirationDate: fromDateInput(form.value.expirationDate),
  })

  if (!result.success) {
    console.error(`${logPrefix} VALIDATION FAILED`, result.error.issues)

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

  console.log(`${logPrefix} PRODUCT SAVED`, result.data)

  emit('success')
  open.value = false
  resetForm()
}


</script>

<template>
  <div>
    <button v-if="showTrigger && !isEdit" type="button" class="btn-primary" @click="openModal">
      <slot name="trigger">
        + Add Product
      </slot>
    </button>

    <div v-if="open" class="modal-overlay" data-testid="product-form-dialog" @click.self="closeModal">
      <div class="modal">
        <header class="modal-header">
          <h2>
            {{ isEdit ? 'Edit Product' : 'Add Product' }}
          </h2>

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

<style scoped>
* {
  box-sizing: border-box;
}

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

.field-row {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 1rem;
}

.modal-footer {
  display: flex;
  justify-content: flex-end;
  flex-wrap: wrap;
  gap: 0.75rem;
  margin-top: 0.5rem;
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

@media (max-width: 480px) {
  .modal-overlay {
    padding: 0.5rem;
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

@media (max-width: 320px) {
  .modal-header h2 {
    font-size: 1.1rem;
  }

  .modal-body {
    padding: 0.85rem;
  }
}
</style>
