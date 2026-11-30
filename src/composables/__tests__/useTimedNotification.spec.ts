
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent } from 'vue'
import { mount } from '@vue/test-utils'
import { useTimedNotification } from '../useTimedNotification'

describe('useTimedNotification', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.clearAllTimers()
    vi.useRealTimers()
  })

  it('initializes with the notification hidden', () => {
    const { isVisible } = useTimedNotification()

    expect(isVisible.value).toBe(false)
  })

  it('shows the notification when show is called', () => {
    const { isVisible, show } = useTimedNotification()

    show()

    expect(isVisible.value).toBe(true)
  })

  it('hides the notification after the default duration', () => {
    const { isVisible, show } = useTimedNotification()

    show()

    expect(isVisible.value).toBe(true)

    vi.advanceTimersByTime(2999)

    expect(isVisible.value).toBe(true)

    vi.advanceTimersByTime(1)

    expect(isVisible.value).toBe(false)
  })

  it('uses a custom notification duration', () => {
    const { isVisible, show } = useTimedNotification(5000)

    show()

    vi.advanceTimersByTime(4999)

    expect(isVisible.value).toBe(true)

    vi.advanceTimersByTime(1)

    expect(isVisible.value).toBe(false)
  })

  it('resets the timeout when show is called again', () => {
    const { isVisible, show } = useTimedNotification(3000)

    show()

    vi.advanceTimersByTime(2000)

    show()

    expect(isVisible.value).toBe(true)

    vi.advanceTimersByTime(2000)

    expect(isVisible.value).toBe(true)

    vi.advanceTimersByTime(1000)

    expect(isVisible.value).toBe(false)
  })

  it('clears the previous timeout when show is called again', () => {
    const clearTimeoutSpy = vi.spyOn(globalThis, 'clearTimeout')
    const { show } = useTimedNotification(3000)

    show()
    show()

    expect(clearTimeoutSpy).toHaveBeenCalledTimes(1)
  })

  it('clears the timeout when the component is unmounted', () => {
    let showNotification!: () => void

    const wrapper = mount(defineComponent({
      setup() {
        const { show } = useTimedNotification(3000)
        showNotification = show

        return () => null
      },
    }))

    showNotification()

    expect(vi.getTimerCount()).toBe(1)

    wrapper.unmount()

    expect(vi.getTimerCount()).toBe(0)
  })

  it('does not hide the notification after unmounting', () => {
    let isNotificationVisible: ReturnType<typeof useTimedNotification>['isVisible']
    let showNotification!: () => void

    const wrapper = mount(defineComponent({
      setup() {
        const notification = useTimedNotification(3000)

        isNotificationVisible = notification.isVisible
        showNotification = notification.show

        return () => null
      },
    }))

    showNotification()

    expect(isNotificationVisible!.value).toBe(true)

    wrapper.unmount()

    vi.advanceTimersByTime(3000)

    expect(isNotificationVisible!.value).toBe(true)
  })
})
