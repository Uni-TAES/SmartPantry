
import { describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'

import ProductNotFound from '../BarcodeProductNotFound.vue'

const stubs = {
  Dialog: {
    props: ['open'],
    emits: ['update:open'],
    template: '<div data-testid="dialog" :data-open="open"><slot /></div>',
  },
  DialogContent: {
    template: '<div data-testid="product-not-found"><slot /></div>',
  },
  DialogHeader: {
    template: '<div><slot /></div>',
  },
  DialogTitle: {
    template: '<h2><slot /></h2>',
  },
  DialogDescription: {
    template: '<p><slot /></p>',
  },
  DialogFooter: {
    template: '<footer><slot /></footer>',
  },
  Button: {
    props: ['variant'],
    template: '<button :data-variant="variant" @click="$emit(\'click\')"><slot /></button>',
    emits: ['click'],
  },
}

function mountComponent(open = true) {
  return mount(ProductNotFound, {
    props: {
      open,
      'onUpdate:open': vi.fn(),
    },
    global: {
      stubs,
    },
  })
}

describe('ProductNotFound', () => {
  describe('rendering', () => {
    it('renders the dialog title and description', () => {
      const wrapper = mountComponent()

      expect(wrapper.find('[data-testid="product-not-found"]').exists()).toBe(true)
      expect(wrapper.text()).toContain('Product not found')
      expect(wrapper.text()).toContain(
        "We couldn't find this barcode in Open Food Facts.",
      )
      expect(wrapper.text()).toContain(
        'You can try another barcode or add the product yourself.',
      )
    })

    it('renders all three available actions', () => {
      const wrapper = mountComponent()

      expect(wrapper.text()).toContain('Scan another barcode')
      expect(wrapper.text()).toContain('Upload barcode image')
      expect(wrapper.text()).toContain('Add product manually')
    })

    it('uses the expected button variants', () => {
      const wrapper = mountComponent()
      const buttons = wrapper.findAll('button')

      expect(buttons[0].attributes('data-variant')).toBeUndefined()
      expect(buttons[1].attributes('data-variant')).toBe('outline')
      expect(buttons[2].attributes('data-variant')).toBe('ghost')
    })
  })

  describe('actions', () => {
    it('emits scanAgain when Scan another barcode is clicked', async () => {
      const wrapper = mountComponent()

      await wrapper.findAll('button')[0].trigger('click')

      expect(wrapper.emitted('scanAgain')).toHaveLength(1)
    })

    it('emits upload when Upload barcode image is clicked', async () => {
      const wrapper = mountComponent()

      await wrapper.findAll('button')[1].trigger('click')

      expect(wrapper.emitted('upload')).toHaveLength(1)
    })

    it('emits addManually when Add product manually is clicked', async () => {
      const wrapper = mountComponent()

      await wrapper.findAll('button')[2].trigger('click')

      expect(wrapper.emitted('addManually')).toHaveLength(1)
    })
  })

  describe('model', () => {
    it('passes the initial open state to the dialog', () => {
      const wrapper = mountComponent(false)

      expect(wrapper.find('[data-testid="dialog"]').attributes('data-open')).toBe('false')
    })

    it('updates the dialog when the open prop changes', async () => {
      const wrapper = mountComponent(false)

      await wrapper.setProps({
        open: true,
      })

      expect(wrapper.find('[data-testid="dialog"]').attributes('data-open')).toBe('true')
    })

    it('emits update:open when the dialog model changes', async () => {
      const onUpdateOpen = vi.fn()

      const wrapper = mount(ProductNotFound, {
        props: {
          open: true,
          'onUpdate:open': onUpdateOpen,
        },
        global: {
          stubs: {
            ...stubs,
            Dialog: {
              props: ['open'],
              emits: ['update:open'],
              template: '<div><button data-testid="close-dialog" @click="$emit(\'update:open\', false)" /></div>',
            },
          },
        },
      })

      await wrapper.find('[data-testid="close-dialog"]').trigger('click')

      expect(onUpdateOpen).toHaveBeenCalledWith(false)
    })
  })
})
