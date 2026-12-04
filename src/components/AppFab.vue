<script
  setup
  lang="ts"
>
import { ref, type Component } from 'vue'
import { Plus, X } from 'lucide-vue-next'

export interface FabAction {
  id: string
  label: string
  icon?: Component
  disabled?: boolean
  testId: string
}

const props = withDefaults(
  defineProps<{
    actions: FabAction[]
    label?: string
    position?: 'bottom-right' | 'bottom-left' | 'top-right' | 'top-left'
    triggerTestId: string
    menuTestId: string
  }>(),
  {
    label: 'Actions',
    position: 'bottom-right',
  },
)

const emit = defineEmits<{
  action: [id: string]
}>()

const isOpen = ref(false)

const positionClasses = {
  'bottom-right': 'bottom-[calc(1.25rem+env(safe-area-inset-bottom))] right-4 md:bottom-6 md:right-6',
  'bottom-left': 'bottom-[calc(1.25rem+env(safe-area-inset-bottom))] left-4 md:bottom-6 md:left-6',
  'top-right': 'top-6 right-4',
  'top-left': 'top-6 left-4',
}

function selectAction(action: FabAction) {
  if (action.disabled) return

  isOpen.value = false
  emit('action', action.id)
}
</script>

<template>
  <div class="fixed z-40 flex flex-col items-end gap-3" :class="positionClasses[props.position]"
    @keydown.esc="isOpen = false">
    <div v-if="isOpen" :data-testid="props.menuTestId" class="flex flex-col items-end gap-3">
      <button v-for="action in props.actions" :key="action.id" type="button" :disabled="action.disabled"
        :data-testid="action.testId"
        class="flex h-12 items-center gap-2 rounded-full border bg-card px-5 text-sm font-semibold text-foreground shadow-lg transition-all hover:bg-muted disabled:pointer-events-none disabled:opacity-50"
        @click="selectAction(action)">
        <component :is="action.icon" v-if="action.icon" class="size-4" />

        {{ action.label }}
      </button>
    </div>

    <button type="button" :aria-label="isOpen ? 'Close actions' : props.label" :aria-expanded="isOpen"
      :data-testid="props.triggerTestId"
      class="flex size-15 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-xl shadow-primary/25 transition-transform hover:scale-105 active:scale-95"
      @click="isOpen = !isOpen">
      <Transition name="fab-icon" mode="out-in">
        <Plus v-if="!isOpen" key="open" class="size-6" />
        <X v-else key="close" class="size-6" />
      </Transition>
    </button>
  </div>
</template>

<style scoped>
.fab-enter-active,
.fab-leave-active {
  transition: opacity 150ms ease, transform 150ms ease;
}

.fab-enter-from,
.fab-leave-to {
  opacity: 0;
  transform: translateY(10px) scale(0.95);
}

.fab-icon-enter-active,
.fab-icon-leave-active {
  transition: opacity 100ms ease, transform 100ms ease;
}

.fab-icon-enter-from {
  opacity: 0;
  transform: rotate(-90deg);
}

.fab-icon-leave-to {
  opacity: 0;
  transform: rotate(90deg);
}
</style>
