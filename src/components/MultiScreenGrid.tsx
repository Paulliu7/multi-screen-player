import React, {useEffect, useMemo, useRef, useState} from 'react';
import {
  Check,
  ExternalLink,
  Grid2x2,
  Link2,
  Maximize2,
  Pause,
  Play,
  Plus,
  RefreshCw,
  Repeat,
  RotateCcw,
  Search,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {ContentItem, PlatformId, SyncClockState} from '../types';
import {
  computeMasterTimeSec,
  formatCompactNumber,
  formatDuration,
  formatNumber,
  PLATFORM_ACCENT_TEXT,
  PLATFORM_SHORT_LABELS,
} from '../utils/formatters';

interface MultiScreenGridProps {
  screenCount: number;
  onScreenCountChange: (nextCount: number) => void;
  contentItems: ContentItem[];
  onAddContentItem: (item: ContentItem) => void;
  syncClock: SyncClockState;
  onUpdateSyncClock: (updater: (prev: SyncClockState) => SyncClockState) => void;
  focusedContentId: string | null;
  onClearFocusedContent: () => void;
  reloadGeneration: number;
  isOffline: boolean;
  onTriggerManualScreenReload: () => void;
}

const PLATFORMS: Array<{id: 'all' | PlatformId; label: string}> = [
  {id: 'all', label: 'Semua Platform'},
  {id: 'youtube_shorts', label: 'YouTube Shorts'},
  {id: 'facebook_reels', label: 'Reels FB'},
  {id: 'tiktok', label: 'TikTok Video'},
  {id: 'instagram_reels', label: 'Instagram Reels'},
  {id: 'threads', label: 'Threads'},
  {id: 'twitter_video', label: 'Twitter / X Video'},
  {id: 'instagram', label: 'Instagram'},
];

const SCREEN_PRESETS = [1000, 2500, 5000, 10000];

export const MultiScreenGrid: React.FC<MultiScreenGridProps> = ({
  screenCount,
  onScreenCountChange,
  contentItems,
  onAddContentItem,
  syncClock,
  onUpdateSyncClock,
  focusedContentId,
  onClearFocusedContent,
  reloadGeneration,
  isOffline,
  onTriggerManualScreenReload,
}) => {
  const [platformFilter, setPlatformFilter] = useState<'all' | PlatformId>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [columns, setColumns] = useState<number>(6);
  const [viewMode, setViewMode] = useState<'matrix' | 'live_wall'>('matrix');
  const [customCountInput, setCustomCountInput] = useState<string>(String(screenCount));

  // Broadcast URL Injector state (single or multi-link batch)
  const [urlInput, setUrlInput] = useState('');
  const [batchPasteMode, setBatchPasteMode] = useState(false);
  const [urlAssignPlatform, setUrlAssignPlatform] = useState<'all' | PlatformId>('all');
  const [resolvingUrl, setResolvingUrl] = useState(false);
  const [urlFeedback, setUrlFeedback] = useState<string | null>(null);

  // Virtual scroll state
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const [scrollTop, setScrollTop] = useState(0);
  const [viewportHeight, setViewportHeight] = useState(640);

  // Master live timecode ticker (smooth 250ms tick for synchronized bars)
  const [masterSec, setMasterSec] = useState<number>(() =>
    computeMasterTimeSec(
      syncClock.isPlaying,
      syncClock.basePositionSec,
      syncClock.updatedAtMs,
      syncClock.playbackRate,
    ),
  );

  // Selected screen for Live Embed Inspector Modal
  const [inspectedScreenIdx, setInspectedScreenIdx] = useState<number | null>(null);
  const [screenOverrides, setScreenOverrides] = useState<Record<number, number>>({});
  const [reloadingScreens, setReloadingScreens] = useState<Record<number, boolean>>({});
  const iframeRefs = useRef<Record<string, HTMLIFrameElement | null>>({});

  useEffect(() => {
    setCustomCountInput(String(screenCount));
  }, [screenCount]);

  useEffect(() => {
    const update = () => {
      setMasterSec(
        computeMasterTimeSec(
          syncClock.isPlaying,
          syncClock.basePositionSec,
          syncClock.updatedAtMs,
          syncClock.playbackRate,
        ),
      );
    };
    update();
    if (!syncClock.isPlaying) return;
    const id = window.setInterval(update, 250);
    return () => window.clearInterval(id);
  }, [syncClock]);

  // PostMessage sync to active YouTube embed iframes
  useEffect(() => {
    const command = syncClock.isPlaying ? 'playVideo' : 'pauseVideo';
    const muteCommand = syncClock.muted ? 'mute' : 'unMute';
    Object.values(iframeRefs.current).forEach((frame) => {
      if (!frame?.contentWindow) return;
      try {
        frame.contentWindow.postMessage(
          JSON.stringify({event: 'command', func: muteCommand, args: []}),
          '*',
        );
        frame.contentWindow.postMessage(
          JSON.stringify({event: 'command', func: command, args: []}),
          '*',
        );
      } catch {
        // Cross-origin frame might still be booting
      }
    });
  }, [syncClock.isPlaying, syncClock.muted, inspectedScreenIdx, viewMode]);

  useEffect(() => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const obs = new ResizeObserver((entries) => {
      for (const entry of entries) {
        setViewportHeight(entry.contentRect.height);
      }
    });
    obs.observe(el);
    return () => obs.disconnect();
  }, [viewMode]);

  // Filter matching indices out of 0..(screenCount - 1) without allocating 10,000 heavy objects
  const matchingScreenIndices = useMemo(() => {
    const itemCount = Math.max(1, contentItems.length);
    const trimmed = searchQuery.trim().toLowerCase();
    const focusedIndex = focusedContentId
      ? contentItems.findIndex((c) => c.id === focusedContentId)
      : -1;

    if (platformFilter === 'all' && !trimmed && focusedIndex === -1) {
      return null; // Direct O(1) index mapping for all 1,000 - 10,000 screens
    }

    const result: number[] = [];
    for (let i = 0; i < screenCount; i++) {
      const assignedIdx = (i + (screenOverrides[i] ?? 0)) % itemCount;
      const item = contentItems[assignedIdx];
      if (!item) continue;
      if (platformFilter !== 'all' && item.platform !== platformFilter) continue;
      if (focusedIndex !== -1 && assignedIdx !== focusedIndex) continue;
      if (trimmed) {
        const code = `scr-${String(i + 1).padStart(5, '0')}`;
        const matchesCode = code.includes(trimmed) || String(i + 1) === trimmed;
        const matchesTitle = item.title.toLowerCase().includes(trimmed);
        const matchesCreator = item.creator.toLowerCase().includes(trimmed);
        if (!matchesCode && !matchesTitle && !matchesCreator) continue;
      }
      result.push(i);
    }
    return result;
  }, [screenCount, contentItems, platformFilter, searchQuery, focusedContentId, screenOverrides]);

  const totalDisplayedScreens = matchingScreenIndices ? matchingScreenIndices.length : screenCount;
  const rowHeight = columns >= 8 ? 196 : columns === 6 ? 228 : 268;
  const totalRows = Math.ceil(totalDisplayedScreens / columns);
  const overscanRows = 2;
  const startRow = Math.max(0, Math.floor(scrollTop / rowHeight) - overscanRows);
  const visibleRowCount = Math.ceil(viewportHeight / rowHeight) + overscanRows * 2;
  const endRow = Math.min(totalRows - 1, startRow + visibleRowCount);

  const visibleScreenSlots = useMemo(() => {
    const slots: Array<{displayIdx: number; screenNumber: number; item: ContentItem}> = [];
    const itemCount = Math.max(1, contentItems.length);
    for (let r = startRow; r <= endRow; r++) {
      for (let c = 0; c < columns; c++) {
        const displayIdx = r * columns + c;
        if (displayIdx >= totalDisplayedScreens) break;
        const screenNumber = matchingScreenIndices ? matchingScreenIndices[displayIdx] : displayIdx;
        const item = contentItems[(screenNumber + (screenOverrides[screenNumber] ?? 0)) % itemCount];
        if (item) {
          slots.push({displayIdx, screenNumber, item});
        }
      }
    }
    return slots;
  }, [
    startRow,
    endRow,
    columns,
    totalDisplayedScreens,
    matchingScreenIndices,
    contentItems,
    screenOverrides,
  ]);

  const handleApplyCustomCount = () => {
    const parsed = parseInt(customCountInput.replace(/\D/g, ''), 10);
    if (Number.isNaN(parsed)) return;
    const clamped = Math.min(10000, Math.max(1000, parsed));
    setCustomCountInput(String(clamped));
    onScreenCountChange(clamped);
  };

  const handleTogglePlay = () => {
    onUpdateSyncClock((prev) => {
      const currentPos = computeMasterTimeSec(
        prev.isPlaying,
        prev.basePositionSec,
        prev.updatedAtMs,
        prev.playbackRate,
      );
      return {
        ...prev,
        isPlaying: !prev.isPlaying,
        basePositionSec: currentPos,
        updatedAtMs: Date.now(),
      };
    });
  };

  const handleSeek = (nextSec: number) => {
    onUpdateSyncClock((prev) => ({
      ...prev,
      basePositionSec: nextSec,
      updatedAtMs: Date.now(),
    }));
    setMasterSec(nextSec);
    Object.values(iframeRefs.current).forEach((frame) => {
      if (!frame?.contentWindow) return;
      try {
        frame.contentWindow.postMessage(
          JSON.stringify({event: 'command', func: 'seekTo', args: [Math.round(nextSec), true]}),
          '*',
        );
      } catch {
        // ignore
      }
    });
  };

  const handleSingleScreenReload = (screenNumber: number, e: React.MouseEvent) => {
    e.stopPropagation();
    setReloadingScreens((prev) => ({...prev, [screenNumber]: true}));
    window.setTimeout(() => {
      setReloadingScreens((prev) => ({...prev, [screenNumber]: false}));
    }, 650);
  };

  const handleInjectUrl = async (e: React.FormEvent) => {
    e.preventDefault();
    const rawLinks = urlInput
      .split(/[\n,\s]+/)
      .map((s) => s.trim())
      .filter((s) => s.startsWith('http://') || s.startsWith('https://'));

    if (rawLinks.length === 0) {
      setUrlFeedback('Masukkan minimal satu tautan valid (diawali https://).');
      return;
    }

    setResolvingUrl(true);
    setUrlFeedback(null);
    let successCount = 0;
    let lastError: string | null = null;
    const addedPlatforms: string[] = [];

    try {
      for (const link of rawLinks) {
        const res = await fetch('/api/oembed/resolve', {
          method: 'POST',
          headers: {'Content-Type': 'application/json'},
          body: JSON.stringify({url: link}),
        });
        const data = (await res.json()) as {
          ok?: boolean;
          error?: string;
          platform?: PlatformId;
          title?: string;
          creator?: string;
          embedUrl?: string;
          videoId?: string;
          thumbnail?: string;
        };
        if (!res.ok || !data.ok) {
          lastError = data.error || `Gagal memproses ${link}`;
          continue;
        }

        const assignedPlatform: PlatformId =
          urlAssignPlatform !== 'all' ? urlAssignPlatform : data.platform || 'youtube_shorts';

        const newItem: ContentItem = {
          id: `cnt-custom-${Date.now()}-${successCount}`,
          title: data.title || 'Siaran Kustom Multi-Screen',
          creator: data.creator || '@operator_siaran',
          platform: assignedPlatform,
          url: link,
          embedUrl: data.embedUrl,
          videoId: data.videoId,
          thumbnail: data.thumbnail || contentItems[0]?.thumbnail || '',
          durationSec: 60,
          views: 12400,
          likes: 1120,
          comments: 94,
          shares: 210,
          retentionPct: 82.5,
          engagementPct: 11.4,
          velocityPerMin: 980,
          growthDeltaPct: 48.0,
          updatedAt: new Date().toISOString(),
        };

        onAddContentItem(newItem);
        addedPlatforms.push(PLATFORM_SHORT_LABELS[assignedPlatform]);
        successCount += 1;
      }

      if (successCount > 0) {
        setUrlInput('');
        const summaryPlatforms = Array.from(new Set(addedPlatforms)).join(', ');
        setUrlFeedback(
          `${successCount} tautan (${summaryPlatforms}) berhasil disinkronkan ke ${formatNumber(screenCount)} layar.`,
        );
      } else if (lastError) {
        setUrlFeedback(lastError);
      }
    } catch {
      setUrlFeedback('Koneksi ke proxy resolver terganggu.');
    } finally {
      setResolvingUrl(false);
    }
  };

  const inspectedScreenItem = useMemo(() => {
    if (inspectedScreenIdx === null) return null;
    const itemCount = Math.max(1, contentItems.length);
    return contentItems[(inspectedScreenIdx + (screenOverrides[inspectedScreenIdx] ?? 0)) % itemCount];
  }, [inspectedScreenIdx, contentItems, screenOverrides]);

  return (
    <div className="space-y-5">
      {/* Master Sync & Screen Capacity Control Panel */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5">
        <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
          {/* Playback Transport */}
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleTogglePlay}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {syncClock.isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              <span>{syncClock.isPlaying ? 'Jeda Semua' : 'Putar Semua'}</span>
            </button>

            <button
              type="button"
              onClick={() => handleSeek(0)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              title="Sinkronkan ulang semua layar ke 00:00"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Sync 00:00</span>
            </button>

            <button
              type="button"
              onClick={() =>
                onUpdateSyncClock((prev) => ({...prev, loop: !prev.loop}))
              }
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                syncClock.loop
                  ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300'
                  : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
              }`}
            >
              <Repeat className="w-4 h-4" />
              <span>Loop</span>
            </button>

            <button
              type="button"
              onClick={() =>
                onUpdateSyncClock((prev) => ({...prev, muted: !prev.muted}))
              }
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {syncClock.muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              <span>{syncClock.muted ? 'Mute' : 'Audio Aktif'}</span>
            </button>

            <select
              aria-label="Kecepatan pemutaran tersinkronisasi"
              value={syncClock.playbackRate}
              onChange={(e) => {
                const rate = Number(e.target.value);
                onUpdateSyncClock((prev) => ({
                  ...prev,
                  basePositionSec: computeMasterTimeSec(
                    prev.isPlaying,
                    prev.basePositionSec,
                    prev.updatedAtMs,
                    prev.playbackRate,
                  ),
                  updatedAtMs: Date.now(),
                  playbackRate: rate,
                }));
              }}
              className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-mono tabular-nums text-slate-800 dark:text-slate-100"
            >
              <option value={0.5}>0.5x</option>
              <option value={1}>1.0x</option>
              <option value={1.25}>1.25x</option>
              <option value={1.5}>1.5x</option>
              <option value={2}>2.0x</option>
            </select>
          </div>

          {/* Master Scrubber & Cross-Tab Sync */}
          <div className="flex flex-1 items-center gap-3 min-w-[240px] max-w-xl">
            <span className="font-mono text-xs tabular-nums text-slate-600 dark:text-slate-300 w-12 text-right">
              {formatDuration(masterSec)}
            </span>
            <input
              type="range"
              min={0}
              max={59}
              step={1}
              value={Math.floor(masterSec)}
              onChange={(e) => handleSeek(Number(e.target.value))}
              aria-label="Timeline Sinkronisasi Master"
              className="flex-1 accent-blue-600 cursor-pointer"
            />
            <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400 w-12">
              01:00
            </span>
            <button
              type="button"
              onClick={() =>
                onUpdateSyncClock((prev) => ({...prev, syncLock: !prev.syncLock}))
              }
              className={`px-2.5 py-1.5 rounded-md text-xs font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                syncClock.syncLock
                  ? 'border-emerald-600/40 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300'
                  : 'border-slate-200 dark:border-slate-700 text-slate-500'
              }`}
              title="Sinkronisasi antar tab browser via BroadcastChannel"
            >
              {syncClock.syncLock ? 'Sync Tab Terkunci' : 'Sync Lokal'}
            </button>
          </div>
        </div>

        {/* Row 2: 1,000 - 10,000 Screen Capacity + Grid Controls */}
        <div className="pt-4 grid grid-cols-1 lg:grid-cols-12 gap-4 items-end">
          <div className="lg:col-span-5 space-y-2">
            <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-300">
              <span className="font-medium">Kapasitas Multi-Screen (1.000 – 10.000 Layar)</span>
              <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-white">
                {formatNumber(screenCount)} Layar Aktif
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800">
                {SCREEN_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => onScreenCountChange(preset)}
                    className={`px-2.5 py-1.5 rounded-md text-xs font-mono tabular-nums font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      screenCount === preset
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {formatNumber(preset)}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-1.5">
                <input
                  type="number"
                  min={1000}
                  max={10000}
                  step={100}
                  value={customCountInput}
                  onChange={(e) => setCustomCountInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleApplyCustomCount()}
                  aria-label="Jumlah screen kustom 1000 sampai 10000"
                  className="w-24 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-mono tabular-nums text-slate-900 dark:text-slate-100"
                />
                <button
                  type="button"
                  onClick={handleApplyCustomCount}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Terapkan
                </button>
              </div>
            </div>
          </div>

          <div className="lg:col-span-4 space-y-2">
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
              Filter Platform & Pencarian ID Layar
            </label>
            <div className="flex items-center gap-2">
              <select
                value={platformFilter}
                onChange={(e) => setPlatformFilter(e.target.value as 'all' | PlatformId)}
                className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-medium text-slate-800 dark:text-slate-100"
              >
                {PLATFORMS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label}
                  </option>
                ))}
              </select>
              <div className="relative flex-1">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari SCR-0001 atau judul..."
                  className="w-full pl-8 pr-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400"
                />
              </div>
            </div>
          </div>

          <div className="lg:col-span-3 flex flex-wrap items-center justify-start lg:justify-end gap-2">
            <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800">
              <button
                type="button"
                onClick={() => setViewMode('matrix')}
                className={`px-2.5 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                  viewMode === 'matrix'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                Matrix Virtual
              </button>
              <button
                type="button"
                onClick={() => setViewMode('live_wall')}
                className={`px-2.5 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                  viewMode === 'live_wall'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                Live Embed Wall
              </button>
            </div>

            {viewMode === 'matrix' && (
              <select
                aria-label="Jumlah kolom grid"
                value={columns}
                onChange={(e) => setColumns(Number(e.target.value))}
                className="px-2.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-medium text-slate-800 dark:text-slate-100"
              >
                <option value={4}>4 Kolom</option>
                <option value={6}>6 Kolom</option>
                <option value={8}>8 Kolom</option>
                <option value={10}>10 Kolom</option>
              </select>
            )}

            <button
              type="button"
              onClick={onTriggerManualScreenReload}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 whitespace-nowrap shrink-0 cursor-pointer"
              title="Muat ulang seluruh instance layar aktif"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Reload Layar</span>
            </button>
          </div>
        </div>
      </section>

      {/* URL Injector / Playlist Broadcast Bar */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-2.5">
        <form onSubmit={handleInjectUrl} className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-200">
              <Link2 className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              <span>
                Tempel Tautan Video (YouTube Shorts, Reels FB, TikTok Video, Instagram Reels, Threads & Twitter/X Video)
              </span>
            </div>
            <button
              type="button"
              onClick={() => setBatchPasteMode((prev) => !prev)}
              className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
            >
              {batchPasteMode ? 'Mode 1 Baris' : 'Tempel Banyak Link Sekaligus'}
            </button>
          </div>

          <div className="flex flex-col md:flex-row md:items-start gap-2.5">
            {batchPasteMode ? (
              <textarea
                rows={3}
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                placeholder="Tempel beberapa link sekaligus (pisahkan dengan baris baru atau spasi):&#10;https://www.youtube.com/shorts/...&#10;https://www.facebook.com/reel/...&#10;https://www.tiktok.com/@.../video/...&#10;https://www.instagram.com/reel/...&#10;https://www.threads.net/@.../post/...&#10;https://x.com/.../status/..."
                className="flex-1 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-mono text-slate-900 dark:text-slate-100 placeholder:text-slate-400"
              />
            ) : (
              <input
                type="text"
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                placeholder="Tempel link YouTube Shorts, Reels FB, TikTok, IG Reels, Threads, atau X/Twitter..."
                className="flex-1 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400"
              />
            )}

            <div className="flex items-center gap-2 shrink-0">
              <select
                value={urlAssignPlatform}
                onChange={(e) => setUrlAssignPlatform(e.target.value as 'all' | PlatformId)}
                className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-medium text-slate-800 dark:text-slate-100"
              >
                <option value="all">Deteksi Otomatis Platform</option>
                <option value="youtube_shorts">YouTube Shorts</option>
                <option value="facebook_reels">Reels FB</option>
                <option value="tiktok">TikTok Video</option>
                <option value="instagram_reels">Instagram Reels</option>
                <option value="threads">Threads</option>
                <option value="twitter_video">Twitter / X Video</option>
                <option value="instagram">Instagram</option>
              </select>
              <button
                type="submit"
                disabled={resolvingUrl || !urlInput.trim()}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 hover:bg-slate-800 dark:hover:bg-slate-100 disabled:opacity-50 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{resolvingUrl ? 'Memproses...' : 'Tambahkan ke Jaringan'}</span>
              </button>
            </div>
          </div>
        </form>
        {urlFeedback && (
          <p className="mt-2 text-xs text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
            <Check className="w-3.5 h-3.5" />
            <span>{urlFeedback}</span>
          </p>
        )}
        {focusedContentId && (
          <div className="mt-3 pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs">
            <span className="text-slate-700 dark:text-slate-200">
              Menampilkan fokus layar untuk konten lonjakan terpilih ({formatNumber(totalDisplayedScreens)} layar cocok).
            </span>
            <button
              type="button"
              onClick={onClearFocusedContent}
              className="text-blue-600 dark:text-blue-400 font-medium hover:underline cursor-pointer"
            >
              Tampilkan Semua Konten
            </button>
          </div>
        )}
      </section>

      {/* Main Display Surface: Virtualized Matrix (1,000 - 10,000) OR Live Embed Wall */}
      {viewMode === 'matrix' ? (
        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-300">
            <div className="flex items-center gap-2">
              <Grid2x2 className="w-4 h-4 text-slate-500" />
              <span>
                Menampilkan <strong className="font-mono tabular-nums text-slate-900 dark:text-white">{formatNumber(totalDisplayedScreens)}</strong> dari{' '}
                <strong className="font-mono tabular-nums text-slate-900 dark:text-white">{formatNumber(screenCount)}</strong> layar tervirtualisasi
              </span>
              <span aria-hidden="true">·</span>
              <span>Siklus Reload #{reloadGeneration}</span>
            </div>
            <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
              DOM Aktif: {visibleScreenSlots.length} slot · Sinkronisasi Master: {formatDuration(masterSec)}
            </span>
          </div>

          {totalDisplayedScreens === 0 ? (
            <div className="py-20 text-center space-y-3">
              <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
                Tidak ada layar yang cocok dengan filter pencarian.
              </p>
              <button
                type="button"
                onClick={() => {
                  setPlatformFilter('all');
                  setSearchQuery('');
                  onClearFocusedContent();
                }}
                className="px-4 py-2 rounded-lg bg-blue-600 text-white text-xs font-medium cursor-pointer"
              >
                Reset Filter Layar
              </button>
            </div>
          ) : (
            <div
              ref={scrollContainerRef}
              onScroll={(e) => setScrollTop(e.currentTarget.scrollTop)}
              className="h-[640px] overflow-y-auto bg-slate-50 dark:bg-slate-950 p-3"
            >
              <div
                style={{
                  height: `${totalRows * rowHeight}px`,
                  position: 'relative',
                  width: '100%',
                }}
              >
                <div
                  style={{
                    transform: `translateY(${startRow * rowHeight}px)`,
                    gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
                  }}
                  className="grid gap-2.5 absolute inset-x-0 top-0"
                >
                  {visibleScreenSlots.map(({screenNumber, item}) => {
                    const progressPct = ((masterSec % item.durationSec) / item.durationSec) * 100;
                    const isReloading = reloadingScreens[screenNumber] || isOffline;
                    const screenLabel = `SCR-${String(screenNumber + 1).padStart(5, '0')}`;

                    return (
                      <article
                        key={`${screenNumber}-${reloadGeneration}`}
                        onClick={() => setInspectedScreenIdx(screenNumber)}
                        style={{height: `${rowHeight - 10}px`}}
                        className="group relative rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-900 overflow-hidden cursor-pointer flex flex-col justify-between transition-transform duration-150 hover:border-blue-500"
                      >
                        <img
                          src={item.thumbnail}
                          alt={item.title}
                          referrerPolicy="no-referrer"
                          className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-200 ${
                            isReloading ? 'opacity-30' : 'opacity-85 group-hover:opacity-100'
                          }`}
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/35 to-black/70" />

                        {/* Top row: Screen ID & Platform text (no pills) */}
                        <div className="relative z-10 p-2 flex items-center justify-between gap-1 text-[11px] text-white/90">
                          <span className="font-mono tabular-nums font-semibold tracking-tight truncate">
                            {screenLabel}
                          </span>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={(e) => handleSingleScreenReload(screenNumber, e)}
                              className="p-1 rounded hover:bg-white/20 text-white/80 hover:text-white cursor-pointer"
                              title="Muat ulang layar ini"
                            >
                              <RefreshCw
                                className={`w-3 h-3 ${isReloading ? 'animate-spin' : ''}`}
                              />
                            </button>
                            <Maximize2 className="w-3 h-3 text-white/75" />
                          </div>
                        </div>

                        {/* Center status when offline or reloading */}
                        {isReloading && (
                          <div className="relative z-10 px-2 text-center">
                            <p className="text-[11px] font-medium text-amber-300">
                              {isOffline ? 'Menunggu Koneksi...' : 'Memuat Ulang...'}
                            </p>
                          </div>
                        )}

                        {/* Bottom metadata + sync progress */}
                        <div className="relative z-10 p-2 space-y-1.5">
                          <div className="flex items-center gap-1.5 text-[10px] text-slate-200 truncate">
                            <span className="font-semibold text-white">
                              {PLATFORM_SHORT_LABELS[item.platform]}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="truncate">{item.creator}</span>
                          </div>
                          <p className="text-[11px] font-medium text-white leading-tight line-clamp-1">
                            {item.title}
                          </p>
                          <div className="flex items-center justify-between text-[10px] font-mono tabular-nums text-slate-300">
                            <span>{formatDuration(masterSec % item.durationSec)}</span>
                            <span>{formatCompactNumber(item.views)}</span>
                          </div>
                          <div className="h-1 w-full bg-white/20 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-blue-500 transition-[width] duration-200"
                              style={{width: `${Math.min(100, Math.max(4, progressPct))}%`}}
                            />
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </section>
      ) : (
        /* Live Embed Wall: 8 Real Synchronized Players (YouTube Iframe + Vertical Sync Frames) */
        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-300">
            <span>
              Dinding Pemutaran Langsung (8 Slot Embed Utama tersinkronisasi dengan {formatNumber(screenCount)} layar virtual)
            </span>
            <span className="font-mono tabular-nums">
              Clock Master: {formatDuration(masterSec)} · Kecepatan {syncClock.playbackRate}x
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {contentItems.slice(0, 8).map((item, idx) => (
              <div
                key={`${item.id}-${reloadGeneration}`}
                className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-950 overflow-hidden flex flex-col"
              >
                <div className="aspect-[9/14] relative bg-black">
                  {item.embedUrl ? (
                    <iframe
                      ref={(el) => {
                        iframeRefs.current[`wall-${item.id}`] = el;
                      }}
                      src={
                        item.platform === 'youtube_shorts'
                          ? `${item.embedUrl}&mute=${syncClock.muted ? 1 : 0}&autoplay=${
                              syncClock.isPlaying ? 1 : 0
                            }&loop=${syncClock.loop ? 1 : 0}`
                          : item.embedUrl
                      }
                      title={item.title}
                      className="w-full h-full border-0"
                      allow="autoplay; encrypted-media; picture-in-picture"
                      allowFullScreen
                    />
                  ) : (
                    <>
                      <img
                        src={item.thumbnail}
                        alt={item.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover opacity-85"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-black/50 flex flex-col justify-between p-3">
                        <div className="flex items-center justify-between text-xs text-white">
                          <span className="font-mono tabular-nums font-semibold">
                            WALL-0{idx + 1}
                          </span>
                          <a
                            href={item.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-slate-200 hover:text-white underline"
                          >
                            <span>Buka Asli</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        </div>
                        <div className="space-y-1.5">
                          <p className="text-xs font-medium text-white line-clamp-2">
                            {item.title}
                          </p>
                          <div className="h-1 w-full bg-white/25 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-blue-500"
                              style={{
                                width: `${((masterSec % item.durationSec) / item.durationSec) * 100}%`,
                              }}
                            />
                          </div>
                        </div>
                      </div>
                    </>
                  )}
                </div>
                <div className="p-3 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className={`font-semibold ${PLATFORM_ACCENT_TEXT[item.platform]}`}>
                      {PLATFORM_SHORT_LABELS[item.platform]}
                    </span>
                    <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
                      {formatCompactNumber(item.views)} tayangan
                    </span>
                  </div>
                  <p className="text-xs font-medium text-slate-900 dark:text-slate-100 truncate">
                    {item.title}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Screen Inspector & Live Sync Modal */}
      {inspectedScreenIdx !== null && inspectedScreenItem && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/75 flex items-center justify-center p-4"
          onClick={() => setInspectedScreenIdx(null)}
        >
          <div
            className="w-full max-w-3xl rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden grid grid-cols-1 md:grid-cols-2"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="aspect-[9/14] md:aspect-auto md:min-h-[460px] bg-black relative">
              {inspectedScreenItem.embedUrl ? (
                <iframe
                  ref={(el) => {
                    iframeRefs.current['modal-active'] = el;
                  }}
                  src={
                    inspectedScreenItem.platform === 'youtube_shorts'
                      ? `${inspectedScreenItem.embedUrl}&mute=${
                          syncClock.muted ? 1 : 0
                        }&autoplay=${syncClock.isPlaying ? 1 : 0}`
                      : inspectedScreenItem.embedUrl
                  }
                  title={inspectedScreenItem.title}
                  className="w-full h-full border-0 min-h-[420px]"
                  allow="autoplay; encrypted-media; picture-in-picture"
                  allowFullScreen
                />
              ) : (
                <>
                  <img
                    src={inspectedScreenItem.thumbnail}
                    alt={inspectedScreenItem.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-black/40 p-4 flex flex-col justify-end">
                    <p className="text-xs text-slate-300">
                      Embed langsung untuk platform ini dibatasi kebijakan X-Frame penyedia; gunakan tautan asli atau pratinjau tersinkronisasi.
                    </p>
                    <a
                      href={inspectedScreenItem.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-blue-300 hover:text-blue-200 underline"
                    >
                      <span>Buka Konten di {PLATFORM_SHORT_LABELS[inspectedScreenItem.platform]}</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </>
              )}
            </div>

            <div className="p-5 flex flex-col justify-between space-y-5">
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                      SCR-{String(inspectedScreenIdx + 1).padStart(5, '0')} ·{' '}
                      {PLATFORM_SHORT_LABELS[inspectedScreenItem.platform]}
                    </p>
                    <h3 className="mt-1 text-base font-semibold text-slate-900 dark:text-white leading-snug">
                      {inspectedScreenItem.title}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {inspectedScreenItem.creator}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setInspectedScreenIdx(null)}
                    className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-3 pt-3 border-t border-slate-200 dark:border-slate-800 text-xs">
                  <div>
                    <span className="text-slate-500 dark:text-slate-400">Total Tayangan</span>
                    <p className="mt-0.5 font-mono tabular-nums font-semibold text-sm text-slate-900 dark:text-white">
                      {formatNumber(inspectedScreenItem.views)}
                    </p>
                  </div>
                  <div>
                    <span className="text-slate-500 dark:text-slate-400">Velocity / Menit</span>
                    <p className="mt-0.5 font-mono tabular-nums font-semibold text-sm text-slate-900 dark:text-white">
                      {formatNumber(inspectedScreenItem.velocityPerMin)}/mnt
                    </p>
                  </div>
                  <div>
                    <span className="text-slate-500 dark:text-slate-400">Retensi Pemirsa</span>
                    <p className="mt-0.5 font-mono tabular-nums font-semibold text-sm text-slate-900 dark:text-white">
                      {inspectedScreenItem.retentionPct.toFixed(1)}%
                    </p>
                  </div>
                  <div>
                    <span className="text-slate-500 dark:text-slate-400">Engagement Rate</span>
                    <p className="mt-0.5 font-mono tabular-nums font-semibold text-sm text-slate-900 dark:text-white">
                      {inspectedScreenItem.engagementPct.toFixed(1)}%
                    </p>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-200">
                    Ganti Konten pada Layar Ini
                  </label>
                  <select
                    value={contentItems.findIndex((c) => c.id === inspectedScreenItem.id)}
                    onChange={(e) => {
                      const targetContentIdx = Number(e.target.value);
                      const base = inspectedScreenIdx % contentItems.length;
                      const offset =
                        (targetContentIdx - base + contentItems.length) % contentItems.length;
                      setScreenOverrides((prev) => ({
                        ...prev,
                        [inspectedScreenIdx]: offset,
                      }));
                    }}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-slate-100"
                  >
                    {contentItems.map((c, idx) => (
                      <option key={c.id} value={idx}>
                        [{PLATFORM_SHORT_LABELS[c.platform]}] {c.title}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-slate-200 dark:border-slate-800">
                <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                  Sync Clock: {formatDuration(masterSec)}
                </span>
                <button
                  type="button"
                  onClick={handleTogglePlay}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium cursor-pointer"
                >
                  {syncClock.isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  <span>{syncClock.isPlaying ? 'Jeda Master' : 'Putar Master'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
