
import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'

import ProductNotFoundDialog from '../ProductNotFoundDialog.vue'

const dialogStub = {
  template: '<div><slot /></div>',
}


const dialogRootStub = {
  props: ['open'],
  emits: ['update:open'],
  template: `
    <div
      data-testid="dialog-root"
      :data-open="String(open)"
    >
      <slot />
    </div>
  `,
}

describe('ProductNotFoundDialog', () => {
  const mountComponent = (open = true) => mount(ProductNotFoundDialog, {
    props: { open },
    global: {
      stubs: {
        Dialog: dialogRootStub,
        DialogContent: dialogStub,
        DialogHeader: dialogStub,
        DialogTitle: dialogStub,
        DialogDescription: dialogStub,
        DialogFooter: dialogStub,
      },
    },
  })

  it('renders the product not found dialog', () => {
    const wrapper = mountComponent()

    expect(wrapper.find('[data-testid="product-not-found-dialog"]').exists()).toBe(true)
    expect(wrapper.text()).toContain('Product not found')
    expect(wrapper.text()).toContain(
      "We couldn't find this barcode in Open Food Facts.",
    )
    expect(wrapper.text()).toContain(
      'You can try scanning again or add the product manually.',
    )
  })

  it('renders the scan again and add manually buttons', () => {
    const wrapper = mountComponent()

    expect(
      wrapper.find('[data-testid="product-not-found-scan-again"]').exists(),
    ).toBe(true)

    expect(
      wrapper.find('[data-testid="product-not-found-add-manually"]').exists(),
    ).toBe(true)

    expect(wrapper.text()).toContain('Scan again')
    expect(wrapper.text()).toContain('Add product manually')
  })

  it('passes the open prop to the dialog', () => {
    const wrapper = mountComponent(true)

    expect(wrapper.find('[data-testid="dialog-root"]').attributes('data-open')).toBe('true')
  })

  it('emits update:open when the dialog open state changes', async () => {
    const wrapper = mountComponent()
    const dialog = wrapper.find('[data-testid="dialog-root"]')

    await dialog.trigger('click')

    // Emit the event from the Dialog stub itself.
    const dialogComponent = wrapper.findComponent(dialogRootStub)
    await dialogComponent.vm.$emit('update:open', false)

    expect(wrapper.emitted('update:open')).toEqual([[false]])
  })
  it('emits scan-again when the scan again button is clicked', async () => {
    const wrapper = mountComponent()

    await wrapper.find('[data-testid="product-not-found-scan-again"]').trigger('click')

    expect(wrapper.emitted('scan-again')).toHaveLength(1)
  })

  it('emits add-manually when the add manually button is clicked', async () => {
    const wrapper = mountComponent()

    await wrapper.find('[data-testid="product-not-found-add-manually"]').trigger('click')

    expect(wrapper.emitted('add-manually')).toHaveLength(1)
  })

})
