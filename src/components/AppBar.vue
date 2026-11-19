<script setup lang="ts">
import { ref, onMounted, onUnmounted, computed } from 'vue'
import { useAppBar } from '@/composables/useAppBar'

const { config, shouldShow } = useAppBar()

const isScrolled = ref(false)

const handleScroll = () => {
  isScrolled.value = window.scrollY > 4
}

onMounted(() => {
  window.addEventListener('scroll', handleScroll, { passive: true })
})

onUnmounted(() => {
  window.removeEventListener('scroll', handleScroll)
})

const show = computed(() => shouldShow())
</script>

<template>
  <header v-if="show"
    class="sticky top-0 z-40 md:top-16 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60"
    :class="{ 'shadow-sm': isScrolled }">
    <div class="pt-[env(safe-area-inset-top)]">
      <div class="flex h-14 items-center gap-2 px-3">
        <!-- Left -->
        <div class="flex items-center gap-1 shrink-0">
          <component :is="config.left" v-if="config.left" />
        </div>

        <!-- Center -->
        <div class="flex flex-1 items-center min-w-0">
          <div class="flex flex-col overflow-hidden">
            <h1 v-if="config.title" class="truncate text-base font-semibold leading-none tracking-tight">
              {{ config.title }}
            </h1>
            <p v-if="config.subtitle" class="truncate text-xs text-muted-foreground mt-0.5">
              {{ config.subtitle }}
            </p>
          </div>
        </div>

        <!-- Right -->
        <div class="flex items-center gap-2 shrink-0">
          <component :is="config.right" v-if="config.right" />
        </div>
      </div>
    </div>
  </header>
</template>