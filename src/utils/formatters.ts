import {PlatformId} from '../types';

export const PLATFORM_LABELS: Record<PlatformId, string> = {
  youtube_shorts: 'YouTube Shorts',
  facebook_reels: 'Reels FB',
  tiktok: 'TikTok Video',
  instagram_reels: 'Instagram Reels',
  instagram: 'Instagram',
  threads: 'Threads',
  twitter_video: 'Twitter / X Video',
};

export const PLATFORM_SHORT_LABELS: Record<PlatformId, string> = {
  youtube_shorts: 'YT Shorts',
  facebook_reels: 'Reels FB',
  tiktok: 'TikTok',
  instagram_reels: 'IG Reels',
  instagram: 'Instagram',
  threads: 'Threads',
  twitter_video: 'X / Twitter',
};

export const PLATFORM_ACCENT_TEXT: Record<PlatformId, string> = {
  youtube_shorts: 'text-red-600 dark:text-red-400',
  facebook_reels: 'text-blue-600 dark:text-blue-400',
  tiktok: 'text-sky-600 dark:text-sky-400',
  instagram_reels: 'text-fuchsia-600 dark:text-fuchsia-400',
  instagram: 'text-amber-600 dark:text-amber-400',
  threads: 'text-slate-800 dark:text-slate-200',
  twitter_video: 'text-indigo-600 dark:text-indigo-400',
};

export const PLATFORM_CHART_HEX: Record<PlatformId, string> = {
  youtube_shorts: '#DC2626',
  facebook_reels: '#2563EB',
  tiktok: '#0284C7',
  instagram_reels: '#C026D3',
  instagram: '#D97706',
  threads: '#475569',
  twitter_video: '#4F46E5',
};

export function formatNumber(val: number): string {
  return new Intl.NumberFormat('id-ID').format(Math.round(val));
}

export function formatCompactNumber(val: number): string {
  if (val >= 1_000_000) {
    return `${(val / 1_000_000).toFixed(2).replace('.', ',')} jt`;
  }
  if (val >= 1_000) {
    return `${(val / 1_000).toFixed(1).replace('.', ',')} rb`;
  }
  return String(Math.round(val));
}

export function formatDuration(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatRelativeTime(isoString: string): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(isoString).getTime()) / 1000));
  if (diffSec < 60) return `${diffSec} dtk lalu`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin} mnt lalu`;
  const diffHr = Math.floor(diffMin / 60);
  return `${diffHr} jam lalu`;
}

export function computeMasterTimeSec(
  isPlaying: boolean,
  basePositionSec: number,
  updatedAtMs: number,
  playbackRate: number,
  loopDurationSec = 60,
): number {
  const elapsed = isPlaying ? ((Date.now() - updatedAtMs) / 1000) * playbackRate : 0;
  const total = basePositionSec + elapsed;
  return ((total % loopDurationSec) + loopDurationSec) % loopDurationSec;
}
