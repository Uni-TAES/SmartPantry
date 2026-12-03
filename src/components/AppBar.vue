<script setup lang="ts">
import { computed } from 'vue'
import { useAppBar } from '@/composables/useAppBar'

const { config, shouldShow } = useAppBar()

const show = computed(() => shouldShow())
</script>

<template>
  <header v-if="show" class="w-full">
    <div class="container mx-auto max-w-5xl">
      <div class="flex h-16 items-center gap-2 px-2 sm:px-4">
        <!-- Left -->
        <div class="flex items-center gap-1 shrink-0">
          <component :is="config.left" v-if="config.left" />
        </div>

        <!-- Center -->
        <div class="flex flex-1 items-center min-w-0">
          <div class="flex flex-col overflow-hidden">
            <h1 v-if="config.title" class="truncate font-heading text-xl leading-tight font-extrabold tracking-tight">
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