<script
  setup
  lang="ts"
>
import { computed, ref } from 'vue';

import { Button } from '@/components/ui/button';
import type { CookingTimerState } from '@/composables/useCookingTimers';

const props = defineProps<{
  timer: CookingTimerState;
}>();

const emit = defineEmits<{
  start: [];
  pause: [];
  resume: [];
  reset: [];
  'update-duration': [seconds: number];
}>();

const isEditing = ref(false);
const editMinutes = ref(0);
const editSeconds = ref(0);

function formatTime(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;

  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

const displayedTime = computed(() =>
  formatTime(
    props.timer.status === 'idle'
      ? props.timer.durationSeconds
      : props.timer.remainingSeconds,
  ),
);

const editedDuration = computed(
  () => editMinutes.value * 60 + editSeconds.value,
);

const canSave = computed(
  () =>
    Number.isInteger(editMinutes.value) &&
    Number.isInteger(editSeconds.value) &&
    editMinutes.value >= 0 &&
    editSeconds.value >= 0 &&
    editSeconds.value < 60 &&
    editedDuration.value > 0,
);

function openEditor() {
  const seconds =
    props.timer.status === 'idle'
      ? props.timer.durationSeconds
      : props.timer.remainingSeconds;

  editMinutes.value = Math.floor(seconds / 60);
  editSeconds.value = seconds % 60;
  isEditing.value = true;
}

function saveDuration() {
  if (!canSave.value) return;

  emit('update-duration', editedDuration.value);
  isEditing.value = false;
}

function cancelEditing() {
  isEditing.value = false;
}
</script>

<template>
  <section class="rounded-xl border bg-muted/30 p-4" data-testid="cook-mode-timer" :data-timer-status="timer.status">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div>
        <p class="text-sm font-medium text-muted-foreground">Step timer</p>

        <p class="mt-1 font-mono text-3xl font-bold tabular-nums" data-testid="cook-mode-timer-time">
          {{ displayedTime }}
        </p>

        <p class="mt-1 text-xs text-muted-foreground" aria-live="polite">
          <span v-if="timer.status === 'idle'">Ready to start</span>
          <span v-else-if="timer.status === 'running'">Timer running</span>
          <span v-else-if="timer.status === 'paused'">Timer paused</span>
          <span v-else>Time is up</span>
        </p>
      </div>

      <div class="flex flex-wrap gap-2">
        <Button v-if="timer.status === 'idle'" size="sm" data-testid="cook-mode-timer-start" @click="emit('start')">
          Start
        </Button>

        <Button v-else-if="timer.status === 'running'" size="sm" variant="outline" data-testid="cook-mode-timer-pause"
          @click="emit('pause')">
          Pause
        </Button>

        <Button v-else-if="timer.status === 'paused'" size="sm" data-testid="cook-mode-timer-resume"
          @click="emit('resume')">
          Resume
        </Button>

        <span v-else class="self-center text-sm font-medium text-muted-foreground">
          Completed
        </span>

        <Button v-if="timer.status !== 'idle'" size="sm" variant="outline" data-testid="cook-mode-timer-reset"
          @click="emit('reset')">
          Reset
        </Button>

        <Button v-if="timer.status !== 'running'" size="sm" variant="outline" data-testid="cook-mode-timer-edit"
          @click="openEditor">
          Edit
        </Button>
      </div>
    </div>

    <form v-if="isEditing" class="mt-4 border-t pt-4" data-testid="cook-mode-timer-editor"
      @submit.prevent="saveDuration">
      <p class="mb-3 text-sm font-medium">Set timer duration</p>

      <div class="flex items-end gap-3">
        <div class="flex-1">
          <label for="timer-minutes" class="mb-1 block text-xs text-muted-foreground">
            Minutes
          </label>
          <input id="timer-minutes" v-model.number="editMinutes" type="number" min="0" step="1"
            class="w-full rounded-md border bg-background px-3 py-2 text-center font-mono"
            data-testid="cook-mode-timer-minutes" />
        </div>

        <span class="pb-2 font-mono text-xl">:</span>

        <div class="flex-1">
          <label for="timer-seconds" class="mb-1 block text-xs text-muted-foreground">
            Seconds
          </label>
          <input id="timer-seconds" v-model.number="editSeconds" type="number" min="0" max="59" step="1"
            class="w-full rounded-md border bg-background px-3 py-2 text-center font-mono"
            data-testid="cook-mode-timer-seconds" />
        </div>
      </div>

      <p v-if="!canSave" class="mt-2 text-xs text-destructive" data-testid="cook-mode-timer-validation">
        Enter a valid duration greater than zero. Seconds must be between 0 and 59.
      </p>

      <div class="mt-3 flex justify-end gap-2">
        <Button type="button" size="sm" variant="outline" @click="cancelEditing">
          Cancel
        </Button>

        <Button type="submit" size="sm" data-testid="cook-mode-timer-save" :disabled="!canSave">
          Save
        </Button>
      </div>
    </form>
  </section>
</template>
