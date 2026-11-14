import { ref, type Component, type VNode } from 'vue'
import { useRoute } from 'vue-router'

export type AppBarConfig = {
  title?: string
  subtitle?: string
  show?: boolean
  left?: Component | VNode | (() => VNode)
  right?: Component | VNode | (() => VNode)
}

const config = ref<AppBarConfig>({
  title: '',
  subtitle: '',
  show: true,
})

export function useAppBar() {
  const route = useRoute()

  function setAppBar(options: AppBarConfig) {
    config.value = {
      ...config.value,
      ...options,
    }
  }

  function resetAppBar() {
    config.value = {
      title: '',
      subtitle: '',
      show: true,
      left: undefined,
      right: undefined,
    }
  }

  // Automatically hide if route has meta.hideAppBar
  const shouldShow = () => {
    if (route.meta.hideAppBar) return false
    return config.value.show !== false
  }

  return {
    config,
    setAppBar,
    resetAppBar,
    shouldShow,
  }
}