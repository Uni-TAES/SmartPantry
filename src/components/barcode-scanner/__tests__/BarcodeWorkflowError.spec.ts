
import { describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'

import BarcodeWorkflowError from '../BarcodeWorkflowError.vue'

const stubs = {
  Dialog: {
    template: '<div data-testid="dialog"><slot /></div>',
    props: ['open'],
  },
  DialogContent: {
    template: '<div data-testid="barcode-workflow-error"><slot /></div>',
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

function mountComponent(
  props: {
    open?: boolean
    message?: string
    canRetry?: boolean
  } = {},
) {
  return mount(BarcodeWorkflowError, {
    props: {
      open: props.open ?? true,
      message: props.message ?? 'Something went wrong.',
      canRetry: props.canRetry ?? true,
      'onUpdate:open': vi.fn(),
    },
    global: {
      stubs,
    },
  })
}

describe('BarcodeWorkflowError', () => {
  describe('rendering', () => {
    it('renders the error dialog and message', () => {
      const wrapper = mountComponent({
        message: 'Unable to process the barcode.',
      })

      expect(wrapper.find('[data-testid="barcode-workflow-error"]').exists()).toBe(true)
      expect(wrapper.text()).toContain('Something went wrong')
      expect(wrapper.text()).toContain('Unable to process the barcode.')
    })

    it('renders all available actions when retry is allowed', () => {
      const wrapper = mountComponent({
        canRetry: true,
      })

      expect(wrapper.text()).toContain('Try again')
      expect(wrapper.text()).toContain('Scan another barcode')
      expect(wrapper.text()).toContain('Upload another image')
      expect(wrapper.text()).toContain('Add product manually')
    })

    it('hides the retry action when retry is not allowed', () => {
      const wrapper = mountComponent({
        canRetry: false,
      })

      expect(wrapper.text()).not.toContain('Try again')
      expect(wrapper.text()).toContain('Scan another barcode')
      expect(wrapper.text()).toContain('Upload another image')
      expect(wrapper.text()).toContain('Add product manually')
    })

    it('uses the default variant for scan again when retry is unavailable', () => {
      const wrapper = mountComponent({
        canRetry: false,
      })

      const scanAgainButton = wrapper.findAll('button').find(button =>
        button.text() === 'Scan another barcode',
      )

      expect(scanAgainButton?.attributes('data-variant')).toBe('default')
    })

    it('uses the outline variant for scan again when retry is available', () => {
      const wrapper = mountComponent({
        canRetry: true,
      })

      const scanAgainButton = wrapper.findAll('button').find(button =>
        button.text() === 'Scan another barcode',
      )

      expect(scanAgainButton?.attributes('data-variant')).toBe('outline')
    })
  })

  describe('actions', () => {
    it('emits retry when Try again is clicked', async () => {
      const wrapper = mountComponent()

      await wrapper.findAll('button').find(button => button.text() === 'Try again')?.trigger('click')

      expect(wrapper.emitted('retry')).toHaveLength(1)
    })

    it('emits scanAgain when Scan another barcode is clicked', async () => {
      const wrapper = mountComponent()

      await wrapper.findAll('button').find(button => button.text() === 'Scan another barcode')?.trigger('click')

      expect(wrapper.emitted('scanAgain')).toHaveLength(1)
    })

    it('emits upload when Upload another image is clicked', async () => {
      const wrapper = mountComponent()

      await wrapper.findAll('button').find(button => button.text() === 'Upload another image')?.trigger('click')

      expect(wrapper.emitted('upload')).toHaveLength(1)
    })

    it('emits addManually when Add product manually is clicked', async () => {
      const wrapper = mountComponent()

      await wrapper.findAll('button').find(button => button.text() === 'Add product manually')?.trigger('click')

      expect(wrapper.emitted('addManually')).toHaveLength(1)
    })
  })

  describe('model', () => {
    it('initialises the dialog with the supplied open value', () => {
      const wrapper = mountComponent({
        open: false,
      })

      expect(wrapper.find('[data-testid="dialog"]').exists()).toBe(true)
      expect(wrapper.props('open')).toBe(false)
    })

    it('emits update:open when the dialog model changes', async () => {
      const onUpdateOpen = vi.fn()

      const wrapper = mount(BarcodeWorkflowError, {
        props: {
          open: true,
          message: 'Something went wrong.',
          canRetry: true,
          'onUpdate:open': onUpdateOpen,
        },
        global: {
          stubs: {
            ...stubs,
            Dialog: {
              props: ['open'],
              template: '<div><button data-testid="close-dialog" @click="$emit(\'update:open\', false)" /></div>',
              emits: ['update:open'],
            },
          },
        },
      })

      await wrapper.find('[data-testid="close-dialog"]').trigger('click')

      expect(onUpdateOpen).toHaveBeenCalledWith(false)
    })
  })
})
