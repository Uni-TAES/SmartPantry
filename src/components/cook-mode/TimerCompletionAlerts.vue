<script
  setup
  lang="ts"
>
import { CheckCircle2, X } from 'lucide-vue-next';

import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import type { CookingTimerState } from '@/composables/useCookingTimers';

defineProps<{
  alerts: CookingTimerState[];
}>();

const emit = defineEmits<{
  dismiss: [stepId: string];
}>();
</script>

<template>
  <div v-if="alerts.length" class="mb-5 space-y-3" aria-live="polite" data-testid="cook-mode-timer-alerts">
    <Alert v-for="timer in alerts" :key="timer.stepId" class="flex items-start justify-between gap-3"
      data-testid="cook-mode-timer-alert">
      <div class="flex items-start gap-2">
        <CheckCircle2 class="mt-0.5 size-5 shrink-0 text-primary" />
        <div>
          <AlertTitle>Step {{ timer.stepNumber }} timer finished</AlertTitle>
          <AlertDescription>{{ timer.instruction }}</AlertDescription>
        </div>
      </div>

      <button type="button" class="shrink-0 rounded-md p-2 hover:bg-muted"
        :aria-label="`Dismiss timer alert for step ${timer.stepNumber}`" data-testid="cook-mode-timer-dismiss"
        @click="emit('dismiss', timer.stepId)">
        <X class="size-4" />
      </button>
    </Alert>
  </div>
</template>
