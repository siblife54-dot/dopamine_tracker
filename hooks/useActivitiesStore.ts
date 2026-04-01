import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppState } from 'react-native';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { Activity, DayRecord, DayView, TimerStatus } from '../types';

const STORAGE_KEY = 'dopamine-tracker-storage';
const DEFAULT_OFFSET_MINUTES = 420;

const pad = (n: number) => String(n).padStart(2, '0');

export const getDateKeyByOffset = (offsetMinutes: number, epochMs = Date.now()) => {
  const shiftedMs = epochMs + offsetMinutes * 60 * 1000;
  const d = new Date(shiftedMs);
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
};

const computeEarned = (byActivity: Record<string, number>, manual = 0) =>
  Object.values(byActivity).reduce((sum, m) => sum + (Number.isFinite(m) ? m : 0), 0) + manual;

type Store = {
  hydrated: boolean;
  activities: Activity[];
  history: DayRecord[];
  lastDateKey: string;
  fixTimeMinutes: number;
  spentSeconds: number;
  earnedManualMinutesToday: number;
  timerStatus: TimerStatus;
  targetEndEpochMs: number | null;
  remainingSeconds: number;

  dayBoundaryOffsetMinutes: number;
  sheetsSyncEnabled: boolean;
  sheetsEndpointUrl: string;
  sheetsSecret: string;
  pendingUploads: DayRecord[];
  lastSuccessfulSyncAt: string | null;

  getTodayKey: () => string;
  getLiveDaySnapshot: () => DayView;
  getDayRecord: (dateKey: string) => DayView | null;
  ensureToday: () => Promise<void>;
  setDayBoundaryOffsetMinutes: (minutes: number) => void;

  adjustSpentSeconds: (deltaSeconds: number) => void;
  setSpentSeconds: (valueSeconds: number) => void;
  setFixTimeMinutes: (valueMinutes: number) => void;
  setEarnedManualMinutesToday: (valueMinutes: number) => void;

  setSheetsSyncEnabled: (value: boolean) => void;
  setSheetsEndpointUrl: (value: string) => void;
  setSheetsSecret: (value: string) => void;

  startTimer: () => void;
  pauseTimer: () => void;

  updateHistoryDay: (dateKey: string, newRecord: DayRecord) => void;
  updateTodayFromEditor: (payload: {
    byActivity: Record<string, number>;
    earnedManualMinutes: number;
    fixTimeMinutes: number;
    spentSeconds: number;
  }) => void;

  syncPendingUploads: () => Promise<void>;
  importFromSheets: () => Promise<void>;
};

let appStateSub: { remove: () => void } | null = null;
let pollInterval: ReturnType<typeof setInterval> | null = null;

export const useActivitiesStore = create<Store>()(
  persist(
    (set, get) => ({
      hydrated: false,
      activities: [
        { id: 'reading', name: 'Reading', defaultMinutes: 30, minutesToday: 0 },
        { id: 'workout', name: 'Workout', defaultMinutes: 45, minutesToday: 0 },
      ],
      history: [],
      lastDateKey: getDateKeyByOffset(DEFAULT_OFFSET_MINUTES),
      fixTimeMinutes: 0,
      spentSeconds: 0,
      earnedManualMinutesToday: 0,
      timerStatus: 'idle',
      targetEndEpochMs: null,
      remainingSeconds: 0,

      dayBoundaryOffsetMinutes: DEFAULT_OFFSET_MINUTES,
      sheetsSyncEnabled: false,
      sheetsEndpointUrl: '',
      sheetsSecret: '',
      pendingUploads: [],
      lastSuccessfulSyncAt: null,

      getTodayKey: () => getDateKeyByOffset(get().dayBoundaryOffsetMinutes),
      getLiveDaySnapshot: () => {
        const state = get();
        const byActivity = Object.fromEntries(state.activities.map((a) => [a.name, a.minutesToday]));
        const earnedMinutes = computeEarned(byActivity, state.earnedManualMinutesToday);
        const availableSeconds = (earnedMinutes + state.fixTimeMinutes) * 60 - state.spentSeconds;
        return {
          dateKey: state.getTodayKey(),
          byActivity,
          earnedMinutes,
          earnedManualMinutes: state.earnedManualMinutesToday,
          fixTimeMinutes: state.fixTimeMinutes,
          spentSeconds: state.spentSeconds,
          isLive: true,
          availableSeconds,
        };
      },
      getDayRecord: (dateKey: string) => {
        const state = get();
        if (dateKey === state.getTodayKey()) return state.getLiveDaySnapshot();
        const hit = state.history.find((d) => d.dateKey === dateKey);
        if (!hit) return null;
        return {
          ...hit,
          earnedManualMinutes: hit.earnedManualMinutes ?? 0,
          isLive: false,
          availableSeconds: (hit.earnedMinutes + hit.fixTimeMinutes) * 60 - hit.spentSeconds,
        };
      },

      ensureToday: async () => {
        const state = get();
        const todayKey = state.getTodayKey();
        if (state.lastDateKey === todayKey) return;

        const snapshot = state.getLiveDaySnapshot();
        const archive: DayRecord = {
          dateKey: snapshot.dateKey,
          earnedMinutes: snapshot.earnedMinutes,
          earnedManualMinutes: snapshot.earnedManualMinutes ?? 0,
          fixTimeMinutes: snapshot.fixTimeMinutes,
          spentSeconds: snapshot.spentSeconds,
          byActivity: snapshot.byActivity,
        };

        set((prev) => {
          const history = [archive, ...prev.history.filter((d) => d.dateKey !== archive.dateKey)];
          const pendingExists = prev.pendingUploads.some((d) => d.dateKey === archive.dateKey);
          return {
            history,
            pendingUploads: pendingExists ? prev.pendingUploads : [archive, ...prev.pendingUploads],
            activities: prev.activities.map((a) => ({ ...a, minutesToday: 0 })),
            fixTimeMinutes: 0,
            spentSeconds: 0,
            earnedManualMinutesToday: 0,
            timerStatus: 'idle' as TimerStatus,
            targetEndEpochMs: null,
            remainingSeconds: 0,
            lastDateKey: todayKey,
          };
        });

        await get().syncPendingUploads();
      },

      setDayBoundaryOffsetMinutes: (minutes) => {
        const clamped = Math.max(-12 * 60, Math.min(14 * 60, minutes));
        set({ dayBoundaryOffsetMinutes: clamped, lastDateKey: getDateKeyByOffset(clamped) });
      },

      adjustSpentSeconds: (deltaSeconds) =>
        set((s) => ({ spentSeconds: Math.max(0, s.spentSeconds + deltaSeconds) })),
      setSpentSeconds: (valueSeconds) => set({ spentSeconds: Math.max(0, Math.trunc(valueSeconds)) }),
      setFixTimeMinutes: (valueMinutes) => set({ fixTimeMinutes: Math.trunc(valueMinutes) }),
      setEarnedManualMinutesToday: (valueMinutes) =>
        set({ earnedManualMinutesToday: Math.trunc(valueMinutes) }),

      setSheetsSyncEnabled: (value) => set({ sheetsSyncEnabled: value }),
      setSheetsEndpointUrl: (value) => set({ sheetsEndpointUrl: value }),
      setSheetsSecret: (value) => set({ sheetsSecret: value }),

      startTimer: () => {
        const state = get();
        const totalSeconds = (state.getLiveDaySnapshot().earnedMinutes + state.fixTimeMinutes) * 60;
        const availableSeconds = totalSeconds - state.spentSeconds;
        set({
          timerStatus: 'running',
          remainingSeconds: Math.max(0, availableSeconds),
          targetEndEpochMs: Date.now() + Math.max(0, availableSeconds) * 1000,
        });
      },
      pauseTimer: () => set({ timerStatus: 'paused', targetEndEpochMs: null }),

      updateHistoryDay: (dateKey, newRecord) =>
        set((s) => ({ history: [newRecord, ...s.history.filter((d) => d.dateKey !== dateKey)] })),
      updateTodayFromEditor: ({ byActivity, earnedManualMinutes, fixTimeMinutes, spentSeconds }) =>
        set((s) => ({
          activities: Object.entries(byActivity).map(([name, minutes], idx) => {
            const hit = s.activities.find((a) => a.name === name);
            return hit
              ? { ...hit, minutesToday: Math.max(0, Math.trunc(minutes)) }
              : {
                  id: `custom-${Date.now()}-${idx}`,
                  name,
                  defaultMinutes: 30,
                  minutesToday: Math.max(0, Math.trunc(minutes)),
                };
          }),
          earnedManualMinutesToday: Math.trunc(earnedManualMinutes),
          fixTimeMinutes: Math.trunc(fixTimeMinutes),
          spentSeconds: Math.max(0, Math.trunc(spentSeconds)),
        })),

      syncPendingUploads: async () => {
        const state = get();
        if (!state.sheetsSyncEnabled || !state.sheetsEndpointUrl || !state.sheetsSecret) return;
        const queue = [...state.pendingUploads];
        const keep: DayRecord[] = [];
        for (const record of queue) {
          try {
            const availableSeconds = (record.earnedMinutes + record.fixTimeMinutes) * 60 - record.spentSeconds;
            const res = await fetch(state.sheetsEndpointUrl, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ secret: state.sheetsSecret, ...record, availableSeconds }),
            });
            if (!res.ok) keep.push(record);
          } catch {
            keep.push(record);
          }
        }
        set({ pendingUploads: keep, lastSuccessfulSyncAt: keep.length < queue.length ? new Date().toISOString() : state.lastSuccessfulSyncAt });
      },

      importFromSheets: async () => {
        const state = get();
        if (!state.sheetsEndpointUrl || !state.sheetsSecret) return;
        const url = `${state.sheetsEndpointUrl}?secret=${encodeURIComponent(state.sheetsSecret)}`;
        const res = await fetch(url);
        const data = await res.json();
        if (!data?.ok || !Array.isArray(data.days)) return;
        const parsed: DayRecord[] = data.days
          .map((d: any) => {
            const byActivity = typeof d.byActivity === 'object' && d.byActivity ? d.byActivity : {};
            const earnedManualMinutes = Number(d.earnedManualMinutes ?? 0);
            const earnedMinutes = Number.isFinite(Number(d.earnedMinutes))
              ? Number(d.earnedMinutes)
              : computeEarned(byActivity, earnedManualMinutes);
            return {
              dateKey: String(d.dateKey),
              byActivity,
              earnedManualMinutes,
              earnedMinutes,
              fixTimeMinutes: Number(d.fixTimeMinutes ?? 0),
              spentSeconds: Number(d.spentSeconds ?? 0),
            } as DayRecord;
          })
          .filter((d) => d.dateKey);

        set((s) => {
          const merged = [...s.history];
          for (const record of parsed) {
            const idx = merged.findIndex((h) => h.dateKey === record.dateKey);
            if (idx >= 0) merged[idx] = record;
            else merged.push(record);
          }
          merged.sort((a, b) => b.dateKey.localeCompare(a.dateKey));
          return { history: merged };
        });
      },
    }),
    {
      name: STORAGE_KEY,
      storage: createJSONStorage(() => AsyncStorage),
      version: 2,
      migrate: (persisted: any) => ({
        ...persisted,
        dayBoundaryOffsetMinutes: persisted?.dayBoundaryOffsetMinutes ?? DEFAULT_OFFSET_MINUTES,
        earnedManualMinutesToday: persisted?.earnedManualMinutesToday ?? 0,
        sheetsSyncEnabled: persisted?.sheetsSyncEnabled ?? false,
        sheetsEndpointUrl: persisted?.sheetsEndpointUrl ?? '',
        sheetsSecret: persisted?.sheetsSecret ?? '',
        pendingUploads: persisted?.pendingUploads ?? [],
        lastSuccessfulSyncAt: persisted?.lastSuccessfulSyncAt ?? null,
        history: (persisted?.history ?? []).map((d: DayRecord) => ({ ...d, earnedManualMinutes: d.earnedManualMinutes ?? 0 })),
      }),
      onRehydrateStorage: () => (state) => {
        if (!state) return;
        state.ensureToday();
        state.syncPendingUploads();
        setTimeout(() => state.ensureToday(), 100);
        set({ hydrated: true });

        appStateSub?.remove();
        appStateSub = AppState.addEventListener('change', (next) => {
          if (next === 'active') {
            state.ensureToday();
            state.syncPendingUploads();
          }
        });

        if (pollInterval) clearInterval(pollInterval);
        pollInterval = setInterval(() => state.ensureToday(), 45_000);
      },
    }
  )
);
