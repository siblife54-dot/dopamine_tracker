export type TimerStatus = 'idle' | 'running' | 'paused';

export type Activity = {
  id: string;
  name: string;
  defaultMinutes: number;
  minutesToday: number;
};

export type DayRecord = {
  dateKey: string;
  earnedMinutes: number;
  earnedManualMinutes?: number;
  fixTimeMinutes: number;
  spentSeconds: number;
  byActivity: Record<string, number>;
};

export type DayView = DayRecord & {
  isLive: boolean;
  availableSeconds: number;
};
