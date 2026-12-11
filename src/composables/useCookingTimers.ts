
import { computed, onScopeDispose, reactive } from 'vue';

import type { RecipeStep } from '@/types/recipe';

export type CookingTimerStatus = 'idle' | 'running' | 'paused' | 'completed';

export interface CookingTimerState {
  stepId: string;
  stepNumber: number;
  instruction: string;
  durationSeconds: number;
  remainingSeconds: number;
  status: CookingTimerStatus;
  deadlineAt?: number;
  dismissed: boolean;
}

const AUTO_DISMISS_DELAY = 5000;

export function useCookingTimers() {
  const timers = reactive<Record<string, CookingTimerState>>({});
  let interval: ReturnType<typeof setInterval> | undefined;

  const alertTimeouts = new Map<string, ReturnType<typeof setTimeout>>();

  const alerts = computed(() =>
    Object.values(timers).filter(
      (timer) => timer.status === 'completed' && !timer.dismissed,
    ),
  );

  function clearAlertTimeout(stepId: string) {
    const timeout = alertTimeouts.get(stepId);

    if (timeout !== undefined) {
      clearTimeout(timeout);
      alertTimeouts.delete(stepId);
    }
  }

  function scheduleAlertDismiss(stepId: string) {
    clearAlertTimeout(stepId);

    const timeout = setTimeout(() => {
      dismiss(stepId);
      alertTimeouts.delete(stepId);
    }, AUTO_DISMISS_DELAY);

    alertTimeouts.set(stepId, timeout);
  }

  function stopIntervalIfIdle() {
    const hasRunningTimer = Object.values(timers).some(
      (timer) => timer.status === 'running',
    );

    if (!hasRunningTimer && interval !== undefined) {
      clearInterval(interval);
      interval = undefined;
    }
  }

  function updateTimer(timer: CookingTimerState) {
    if (timer.status !== 'running' || timer.deadlineAt === undefined) return;

    timer.remainingSeconds = Math.max(
      0,
      Math.ceil((timer.deadlineAt - Date.now()) / 1000),
    );

    if (timer.remainingSeconds === 0) {
      timer.status = 'completed';
      timer.deadlineAt = undefined;
      timer.dismissed = false;
      scheduleAlertDismiss(timer.stepId);
    }
  }

  function tick() {
    Object.values(timers).forEach(updateTimer);
    stopIntervalIfIdle();
  }

  function ensureInterval() {
    if (interval === undefined) {
      interval = setInterval(tick, 250);
    }
  }

  function setSteps(steps: RecipeStep[]) {
    clear();

    for (const step of steps) {
      const durationSeconds = step.durationSeconds;

      if (
        durationSeconds === undefined ||
        !Number.isFinite(durationSeconds) ||
        durationSeconds <= 0
      ) {
        continue;
      }

      const stepId = String(step.number);
      const normalizedDuration = Math.ceil(durationSeconds);

      timers[stepId] = {
        stepId,
        stepNumber: step.number,
        instruction: step.instruction,
        durationSeconds: normalizedDuration,
        remainingSeconds: normalizedDuration,
        status: 'idle',
        dismissed: false,
      };
    }
  }

  function start(stepId: string) {
    const timer = timers[stepId];

    if (!timer || timer.status === 'running' || timer.status === 'completed') {
      return;
    }

    if (timer.remainingSeconds <= 0) {
      timer.remainingSeconds = 0;
      timer.status = 'completed';
      timer.deadlineAt = undefined;
      timer.dismissed = false;
      scheduleAlertDismiss(stepId);
      return;
    }

    timer.status = 'running';
    timer.deadlineAt = Date.now() + timer.remainingSeconds * 1000;

    ensureInterval();
  }

  function pause(stepId: string) {
    const timer = timers[stepId];

    if (!timer || timer.status !== 'running') return;

    updateTimer(timer);

    if (timer.status === 'running') {
      timer.status = 'paused';
      timer.deadlineAt = undefined;
    }

    stopIntervalIfIdle();
  }

  function resume(stepId: string) {
    const timer = timers[stepId];

    if (!timer || timer.status !== 'paused') return;

    start(stepId);
  }

  function reset(stepId: string) {
    const timer = timers[stepId];

    if (!timer) return;

    clearAlertTimeout(stepId);

    timer.remainingSeconds = timer.durationSeconds;
    timer.status = 'idle';
    timer.deadlineAt = undefined;
    timer.dismissed = false;

    stopIntervalIfIdle();
  }

  function dismiss(stepId: string) {
    const timer = timers[stepId];

    if (!timer || timer.status !== 'completed') return;

    clearAlertTimeout(stepId);
    timer.dismissed = true;
  }

  function clear() {
    if (interval !== undefined) {
      clearInterval(interval);
      interval = undefined;
    }

    alertTimeouts.forEach((timeout) => clearTimeout(timeout));
    alertTimeouts.clear();

    Object.keys(timers).forEach((key) => delete timers[key]);
  }

  function updateDuration(stepId: string, durationSeconds: number) {
    const timer = timers[stepId];

    if (
      !timer ||
      timer.status === 'running' ||
      !Number.isFinite(durationSeconds) ||
      !Number.isInteger(durationSeconds) ||
      durationSeconds <= 0
    ) {
      return;
    }

    clearAlertTimeout(stepId);

    timer.durationSeconds = durationSeconds;
    timer.remainingSeconds = durationSeconds;
    timer.deadlineAt = undefined;
    timer.dismissed = false;

    if (timer.status === 'completed') {
      timer.status = 'idle';
    }
  }

  onScopeDispose(clear);

  return {
    timers,
    alerts,
    setSteps,
    start,
    pause,
    resume,
    reset,
    updateDuration,
    dismiss,
    clear,
  };
}
