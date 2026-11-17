
import { onBeforeUnmount, ref } from 'vue'

export function useTimedNotification(duration = 3000) {
  const isVisible = ref(false)

  let timeout: ReturnType<typeof setTimeout> | undefined

  function show() {
    isVisible.value = true

    if (timeout) {
      clearTimeout(timeout)
    }

    timeout = setTimeout(() => {
      isVisible.value = false
      timeout = undefined
    }, duration)
  }

  function hide() {
    isVisible.value = false

    if (timeout) {
      clearTimeout(timeout)
      timeout = undefined
    }
  }

  onBeforeUnmount(hide)

  return {
    isVisible,
    show,
    hide,
  }
}
