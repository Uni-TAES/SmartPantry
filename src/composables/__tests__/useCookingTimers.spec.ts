import { effectScope } from 'vue';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { useCookingTimers } from '@/composables/useCookingTimers';
import type { RecipeStep } from '@/types/recipe';

const steps: RecipeStep[] = [
  {
    number: 1,
    instruction: 'Boil the water.',
    ingredients: [],
    durationSeconds: 4,
  },
  {
    number: 2,
    instruction: 'Cook the pasta.',
    ingredients: [],
    durationSeconds: 8,
  },
];

describe('useCookingTimers', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('automatically dismisses a completion alert after five seconds', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-04T12:00:00'));

    const scope = effectScope();
    const cookingTimers = scope.run(() => useCookingTimers())!;
    cookingTimers.setSteps(steps);
    cookingTimers.start('1');

    vi.advanceTimersByTime(4000);

    expect(cookingTimers.alerts.value).toHaveLength(1);
    expect(cookingTimers.timers['1']?.status).toBe('completed');
    expect(cookingTimers.timers['1']?.remainingSeconds).toBe(0);

    vi.advanceTimersByTime(4999);
    expect(cookingTimers.alerts.value).toHaveLength(1);

    vi.advanceTimersByTime(1);
    expect(cookingTimers.alerts.value).toHaveLength(0);

    // Auto-dismissal must not reset the completed timer.
    expect(cookingTimers.timers['1']?.status).toBe('completed');
    expect(cookingTimers.timers['1']?.remainingSeconds).toBe(0);

    scope.stop();
  });

  it('automatically dismisses multiple completion alerts independently', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-04T12:00:00'));

    const scope = effectScope();
    const cookingTimers = scope.run(() => useCookingTimers())!;
    cookingTimers.setSteps(steps);
    cookingTimers.start('1');
    cookingTimers.start('2');

    vi.advanceTimersByTime(4000);

    expect(cookingTimers.alerts.value).toHaveLength(1);
    expect(cookingTimers.alerts.value[0]?.stepId).toBe('1');

    vi.advanceTimersByTime(4000);

    expect(cookingTimers.alerts.value).toHaveLength(2);

    // The first alert has been visible for five seconds.
    vi.advanceTimersByTime(1000);

    expect(cookingTimers.alerts.value).toHaveLength(1);
    expect(cookingTimers.alerts.value[0]?.stepId).toBe('2');

    // The second alert has its own five-second timeout.
    vi.advanceTimersByTime(4000);

    expect(cookingTimers.alerts.value).toHaveLength(0);

    scope.stop();
  });

  it('updates the duration of an idle timer', () => {
    const scope = effectScope();
    const cookingTimers = scope.run(() => useCookingTimers())!;
    cookingTimers.setSteps(steps);

    cookingTimers.updateDuration('1', 10);

    expect(cookingTimers.timers['1']).toMatchObject({
      durationSeconds: 10,
      remainingSeconds: 10,
      status: 'idle',
    });

    scope.stop();
  });

  it('allows editing a paused timer and resumes with the updated duration', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-04T12:00:00'));

    const scope = effectScope();
    const cookingTimers = scope.run(() => useCookingTimers())!;
    cookingTimers.setSteps(steps);
    cookingTimers.start('1');

    vi.advanceTimersByTime(1000);
    cookingTimers.pause('1');
    cookingTimers.updateDuration('1', 10);

    expect(cookingTimers.timers['1']).toMatchObject({
      durationSeconds: 10,
      remainingSeconds: 10,
      status: 'paused',
    });

    cookingTimers.resume('1');
    vi.advanceTimersByTime(3000);

    expect(cookingTimers.timers['1']).toMatchObject({
      status: 'running',
      remainingSeconds: 7,
    });

    scope.stop();
  });

  it('does not allow editing a running timer', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-04T12:00:00'));

    const scope = effectScope();
    const cookingTimers = scope.run(() => useCookingTimers())!;
    cookingTimers.setSteps(steps);
    cookingTimers.start('1');

    cookingTimers.updateDuration('1', 10);

    expect(cookingTimers.timers['1']).toMatchObject({
      durationSeconds: 4,
      remainingSeconds: 4,
      status: 'running',
    });

    scope.stop();
  });

  it('returns a completed timer to idle when its duration is edited', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-04T12:00:00'));

    const scope = effectScope();
    const cookingTimers = scope.run(() => useCookingTimers())!;
    cookingTimers.setSteps(steps);
    cookingTimers.start('1');

    vi.advanceTimersByTime(4000);

    expect(cookingTimers.alerts.value).toHaveLength(1);

    cookingTimers.updateDuration('1', 12);

    expect(cookingTimers.timers['1']).toMatchObject({
      durationSeconds: 12,
      remainingSeconds: 12,
      status: 'idle',
      dismissed: false,
    });
    expect(cookingTimers.alerts.value).toHaveLength(0);

    // The old auto-dismiss timeout must have been cleared.
    vi.advanceTimersByTime(5000);
    expect(cookingTimers.timers['1']?.remainingSeconds).toBe(12);

    scope.stop();
  });

  it('resets an edited timer to its saved custom duration', () => {
    const scope = effectScope();
    const cookingTimers = scope.run(() => useCookingTimers())!;
    cookingTimers.setSteps(steps);

    cookingTimers.updateDuration('1', 15);
    cookingTimers.start('1');
    cookingTimers.reset('1');

    expect(cookingTimers.timers['1']).toMatchObject({
      durationSeconds: 15,
      remainingSeconds: 15,
      status: 'idle',
    });

    scope.stop();
  });

  it('rejects invalid timer durations', () => {
    const scope = effectScope();
    const cookingTimers = scope.run(() => useCookingTimers())!;
    cookingTimers.setSteps(steps);

    for (const duration of [0, -1, 1.5, Number.NaN, Number.POSITIVE_INFINITY]) {
      cookingTimers.updateDuration('1', duration);
    }

    expect(cookingTimers.timers['1']).toMatchObject({
      durationSeconds: 4,
      remainingSeconds: 4,
      status: 'idle',
    });

    scope.stop();
  });

  it('cleans up running intervals and pending alert timeouts when disposed', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-04T12:00:00'));

    const scope = effectScope();
    const cookingTimers = scope.run(() => useCookingTimers())!;
    cookingTimers.setSteps(steps);
    cookingTimers.start('1');

    expect(vi.getTimerCount()).toBe(1);

    scope.stop();

    expect(vi.getTimerCount()).toBe(0);
  });



  it('starts a timer only once when Start is called repeatedly', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-04T12:00:00'));

    const scope = effectScope();
    const cookingTimers = scope.run(() => useCookingTimers())!;
    cookingTimers.setSteps(steps);

    cookingTimers.start('1');
    cookingTimers.start('1');

    expect(cookingTimers.timers['1']?.status).toBe('running');
    expect(vi.getTimerCount()).toBe(1);

    scope.stop();
  });

  it('pauses and resumes from the remaining time', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-04T12:00:00'));

    const scope = effectScope();
    const cookingTimers = scope.run(() => useCookingTimers())!;
    cookingTimers.setSteps(steps);
    cookingTimers.start('1');

    vi.advanceTimersByTime(1000);
    expect(cookingTimers.timers['1']?.remainingSeconds).toBe(3);

    cookingTimers.pause('1');
    expect(cookingTimers.timers['1']?.status).toBe('paused');

    vi.advanceTimersByTime(5000);
    expect(cookingTimers.timers['1']?.remainingSeconds).toBe(3);

    cookingTimers.resume('1');
    vi.advanceTimersByTime(3000);

    expect(cookingTimers.timers['1']?.status).toBe('completed');
    expect(cookingTimers.timers['1']?.remainingSeconds).toBe(0);

    scope.stop();
  });

  it('keeps timers independent and exposes a dismissible completion alert', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-04T12:00:00'));

    const scope = effectScope();
    const cookingTimers = scope.run(() => useCookingTimers())!;
    cookingTimers.setSteps(steps);
    cookingTimers.start('1');
    cookingTimers.start('2');

    vi.advanceTimersByTime(4000);

    expect(cookingTimers.timers['1']?.status).toBe('completed');
    expect(cookingTimers.timers['2']?.status).toBe('running');
    expect(cookingTimers.alerts.value).toHaveLength(1);
    expect(cookingTimers.alerts.value[0]?.instruction).toBe('Boil the water.');

    cookingTimers.dismiss('1');

    expect(cookingTimers.alerts.value).toHaveLength(0);
    expect(cookingTimers.timers['1']?.remainingSeconds).toBe(0);

    scope.stop();
  });

  it('resets a completed timer to its original duration', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-04T12:00:00'));

    const scope = effectScope();
    const cookingTimers = scope.run(() => useCookingTimers())!;
    cookingTimers.setSteps(steps);
    cookingTimers.start('1');

    vi.advanceTimersByTime(4000);
    cookingTimers.reset('1');

    expect(cookingTimers.timers['1']?.status).toBe('idle');
    expect(cookingTimers.timers['1']?.remainingSeconds).toBe(4);
    expect(cookingTimers.alerts.value).toHaveLength(0);

    scope.stop();
  });

  it('does not create timers for steps without a duration', () => {
    const scope = effectScope();
    const cookingTimers = scope.run(() => useCookingTimers())!;
    cookingTimers.setSteps([
      { number: 1, instruction: 'Chop the onion.', ingredients: [] },
    ]);

    expect(Object.keys(cookingTimers.timers)).toHaveLength(0);
    scope.stop();
  });
});
