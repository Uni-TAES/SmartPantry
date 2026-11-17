
import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'

import ProductLoading from '../ProductLoading.vue'

const stubs = {
  Dialog: {
    props: ['open'],
    template: '<div data-testid="dialog" :data-open="open"><slot /></div>',
  },
  DialogContent: {
    props: ['showCloseButton'],
    template: '<div data-testid="product-loading" :data-show-close-button="showCloseButton"><slot /></div>',
  },
  DialogTitle: {
    template: '<h2><slot /></h2>',
  },
  DialogDescription: {
    template: '<p><slot /></p>',
  },
}

function mountComponent(open = true) {
  return mount(ProductLoading, {
    props: { open },
    global: {
      stubs,
    },
  })
}

describe('ProductLoading', () => {
  describe('rendering', () => {
    it('renders the loading dialog', () => {
      const wrapper = mountComponent()

      expect(wrapper.find('[data-testid="product-loading"]').exists()).toBe(true)
      expect(wrapper.text()).toContain('Looking up product')
    })

    it('displays the product lookup description', () => {
      const wrapper = mountComponent()

      expect(wrapper.text()).toContain(
        'Retrieving product information from Open Food Facts...',
      )
    })

    it('renders the loading indicator', () => {
      const wrapper = mountComponent()

      expect(wrapper.find('.animate-spin').exists()).toBe(true)
    })

    it('disables the dialog close button', () => {
      const wrapper = mountComponent()

      expect(
        wrapper.find('[data-testid="product-loading"]').attributes('data-show-close-button'),
      ).toBe('false')
    })
  })

  describe('visibility', () => {
    it('passes the open state to the dialog', () => {
      const wrapper = mountComponent(true)

      expect(wrapper.find('[data-testid="dialog"]').attributes('data-open')).toBe('true')
    })

    it('passes the closed state to the dialog', () => {
      const wrapper = mountComponent(false)

      expect(wrapper.find('[data-testid="dialog"]').attributes('data-open')).toBe('false')
    })

    it('updates the dialog when the open prop changes', async () => {
      const wrapper = mountComponent(false)

      await wrapper.setProps({ open: true })

      expect(wrapper.find('[data-testid="dialog"]').attributes('data-open')).toBe('true')
    })
  })
})
