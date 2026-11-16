import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import ProductConfirmation from '../ProductConfirmation.vue' // adjust path
import type { OpenFoodFactsProduct } from '@/services/open-food-facts.service'

const baseProduct: OpenFoodFactsProduct = {
  code: '3017620422003',
  product_name: 'Nutella',
  brands: 'Ferrero',
  quantity: '400 g',
  categories: 'Spreads, Sweet spreads, Chocolate spreads',
  image_url: 'https://example.com/nutella.jpg',
  allergens: 'Milk, Soy, Nuts',
  ingredients_text: 'Sugar, palm oil, hazelnuts, skimmed milk powder, cocoa...',
  nutriments: {
    'energy-kcal_100g': 539,
    fat_100g: 30.9,
    'saturated-fat_100g': 10.6,
    carbohydrates_100g: 57.5,
    sugars_100g: 56.3,
    proteins_100g: 6.3,
    fiber_100g: 0,
    salt_100g: 0.107,
  },
}

function mountDialog(
  product: Partial<OpenFoodFactsProduct> = {},
  open = true,
) {
  return mount(ProductConfirmation, {
    props: {
      product: { ...baseProduct, ...product } as OpenFoodFactsProduct,
      open,
      'onUpdate:open': (v: boolean) => { },
    },
    global: {
      stubs: {
        Dialog: { template: '<div><slot /></div>' },
        DialogContent: { template: '<div data-testid="product-confirmation"><slot /></div>' },
        DialogHeader: { template: '<div><slot /></div>' },
        DialogTitle: { template: '<h2><slot /></h2>' },
        DialogDescription: { template: '<p><slot /></p>' },
        Badge: { template: '<span><slot /></span>' },
        Button: { template: '<button @click="$attrs.onClick"><slot /></button>' },
      },
    },
  })
}

describe('ProductConfirmation', () => {
  it('renders product name, brand and barcode', () => {
    const wrapper = mountDialog()

    expect(wrapper.get('[data-testid="product-name"]').text()).toBe('Nutella')
    expect(wrapper.get('[data-testid="product-brand"]').text()).toBe('Ferrero')
    expect(wrapper.text()).toContain('Barcode: 3017620422003')
  })

  it('shows fallbacks when name / brand / quantity are missing', () => {
    const wrapper = mountDialog({
      product_name: undefined,
      brands: undefined,
      quantity: undefined,
    })

    expect(wrapper.get('[data-testid="product-name"]').text()).toBe('Unknown product')
    expect(wrapper.get('[data-testid="product-brand"]').text()).toBe('Unknown brand')
    expect(wrapper.text()).toContain('Unknown quantity')
  })

  it('renders product image when image_url is present', () => {
    const wrapper = mountDialog()
    const img = wrapper.get('[data-testid="product-image"]')

    expect(img.attributes('src')).toBe(baseProduct.image_url)
    expect(img.attributes('alt')).toBe('Nutella')
  })

  it('shows "No image available" when image_url is missing', () => {
    const wrapper = mountDialog({ image_url: undefined })
    expect(wrapper.text()).toContain('No image available')
    expect(wrapper.find('[data-testid="product-image"]').exists()).toBe(false)
  })

  it('renders allergens as separate badges', () => {
    const wrapper = mountDialog()
    const allergens = wrapper.findAll('[data-testid="product-allergen"]')

    expect(allergens).toHaveLength(3)
    expect(allergens.map(a => a.text())).toEqual(['Milk', 'Soy', 'Nuts'])
  })

  it('does not render allergens section when allergens is empty', () => {
    const wrapper = mountDialog({ allergens: undefined })
    expect(wrapper.find('[data-testid="product-allergen"]').exists()).toBe(false)
  })

  it('renders nutritional values and formats them correctly', () => {
    const wrapper = mountDialog()

    // Integer value stays integer
    expect(wrapper.text()).toContain('539')
    expect(wrapper.text()).toContain('kcal')

    // Decimal is fixed to 1 place
    expect(wrapper.text()).toContain('30.9')
    expect(wrapper.text()).toContain('g')
  })

  it('shows N/A when a nutriment is missing', () => {
    const wrapper = mountDialog({
      nutriments: {
        'energy-kcal_100g': 100,
        // other keys intentionally missing
      },
    })

    // Fat should be N/A
    expect(wrapper.text()).toMatch(/Fat[\s\S]*N\/A/)
  })

  it('renders ingredients when present', () => {
    const wrapper = mountDialog()
    expect(wrapper.get('[data-testid="product-ingredients"]').text())
      .toContain('Sugar, palm oil, hazelnuts')
  })

  it('does not render ingredients section when ingredients_text is missing', () => {
    const wrapper = mountDialog({ ingredients_text: undefined })
    expect(wrapper.find('[data-testid="product-ingredients"]').exists()).toBe(false)
  })


  it('emits "confirm" when the confirm button is clicked', async () => {
    const wrapper = mountDialog()

    await wrapper.get('[data-testid="confirm-product"]').trigger('click')

    expect(wrapper.emitted('confirm')).toHaveLength(1)
  })

  it('emits "reject" when the reject button is clicked', async () => {
    const wrapper = mountDialog()

    await wrapper.get('[data-testid="reject-product"]').trigger('click')

    expect(wrapper.emitted('reject')).toHaveLength(1)
  })
})