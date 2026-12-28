import {useCallback, useEffect, useState} from 'react';

const TIMER_SNAPSHOT_KEY = 'ch27_active_study_timer_v1';

export interface ActiveStudyTimerState {
  running: boolean;
  durationMin: number;
  secondsLeft: number;
  /** Epoch ms when timer will reach zero while running; null when paused */
  targetEndMs: number | null;
  label: string;
  emoji: string;
  phase?: 'focus' | 'break';
  active: boolean;
}

const DEFAULT_TIMER: ActiveStudyTimerState = {
  running: false,
  durationMin: 25,
  secondsLeft: 25 * 60,
  targetEndMs: null,
  label: '',
  emoji: '⏱️',
  phase: 'focus',
  active: false,
};

function loadTimer(): ActiveStudyTimerState {
  try {
    const raw = localStorage.getItem(TIMER_SNAPSHOT_KEY);
    if (!raw) return DEFAULT_TIMER;
    const parsed = JSON.parse(raw) as Partial<ActiveStudyTimerState>;
    const durationMin = Math.max(1, Number(parsed.durationMin) || 25);
    const running = Boolean(parsed.running);
    const targetEndMs = typeof parsed.targetEndMs === 'number' ? parsed.targetEndMs : null;
    const secondsLeft =
      running && targetEndMs
        ? Math.max(0, Math.ceil((targetEndMs - Date.now()) / 1000))
        : Math.max(0, Math.min(durationMin * 60, Number(parsed.secondsLeft) ?? durationMin * 60));
    return {
      running: running && secondsLeft > 0,
      durationMin,
      secondsLeft,
      targetEndMs: running && secondsLeft > 0 ? targetEndMs : null,
      label: typeof parsed.label === 'string' ? parsed.label : '',
      emoji: typeof parsed.emoji === 'string' ? parsed.emoji : '⏱️',
      phase: parsed.phase === 'break' ? 'break' : 'focus',
      active: Boolean(parsed.active) || running || secondsLeft < durationMin * 60,
    };
  } catch {
    return DEFAULT_TIMER;
  }
}

export function useStudyTimer() {
  const [timer, setTimer] = useState<ActiveStudyTimerState>(loadTimer);

  useEffect(() => {
    try {
      localStorage.setItem(TIMER_SNAPSHOT_KEY, JSON.stringify(timer));
    } catch {
      // Ignore storage quota errors
    }
  }, [timer]);

  useEffect(() => {
    if (!timer.running || !timer.targetEndMs) return;
    const tick = () => {
      setTimer((prev) => {
        if (!prev.running || !prev.targetEndMs) return prev;
        const left = Math.max(0, Math.ceil((prev.targetEndMs - Date.now()) / 1000));
        if (left === prev.secondsLeft) return prev;
        if (left <= 0) {
          return {...prev, secondsLeft: 0, running: false, targetEndMs: null};
        }
        return {...prev, secondsLeft: left};
      });
    };
    const id = window.setInterval(tick, 500);
    return () => window.clearInterval(id);
  }, [timer.running, timer.targetEndMs]);

  const syncFromStudyCorner = useCallback(
    (patch: {
      running: boolean;
      durationMin: number;
      secondsLeft: number;
      label: string;
      emoji: string;
      phase?: 'focus' | 'break';
    }) => {
      setTimer((prev) => {
        const isStarted = patch.running || patch.secondsLeft < patch.durationMin * 60;
        const targetEndMs = patch.running ? Date.now() + patch.secondsLeft * 1000 : null;
        if (
          prev.running === patch.running &&
          prev.durationMin === patch.durationMin &&
          Math.abs(prev.secondsLeft - patch.secondsLeft) <= 1 &&
          prev.label === patch.label &&
          prev.emoji === patch.emoji &&
          prev.phase === (patch.phase || 'focus') &&
          prev.active === isStarted
        ) {
          return prev;
        }
        return {
          running: patch.running,
          durationMin: patch.durationMin,
          secondsLeft: patch.secondsLeft,
          targetEndMs,
          label: patch.label,
          emoji: patch.emoji,
          phase: patch.phase || 'focus',
          active: isStarted,
        };
      });
    },
    []
  );

  const toggleRunning = useCallback(() => {
    setTimer((prev) => {
      if (prev.running) {
        const left = prev.targetEndMs
          ? Math.max(0, Math.ceil((prev.targetEndMs - Date.now()) / 1000))
          : prev.secondsLeft;
        return {...prev, running: false, targetEndMs: null, secondsLeft: left, active: true};
      }
      const nextSeconds = prev.secondsLeft > 0 ? prev.secondsLeft : prev.durationMin * 60;
      return {
        ...prev,
        running: true,
        secondsLeft: nextSeconds,
        targetEndMs: Date.now() + nextSeconds * 1000,
        active: true,
      };
    });
  }, []);

  const resetTimer = useCallback(() => {
    setTimer((prev) => ({
      ...prev,
      running: false,
      targetEndMs: null,
      secondsLeft: prev.durationMin * 60,
      active: false,
    }));
  }, []);

  const dismissMiniTimer = useCallback(() => {
    setTimer((prev) => ({...prev, running: false, targetEndMs: null, active: false}));
  }, []);

  return {
    timer,
    syncFromStudyCorner,
    toggleRunning,
    resetTimer,
    dismissMiniTimer,
  };
}
