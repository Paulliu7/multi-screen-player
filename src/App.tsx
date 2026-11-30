import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  Activity,
  BellRing,
  FileDown,
  Flame,
  Grid2x2,
  Menu,
  Moon,
  RefreshCw,
  SlidersHorizontal,
  Sun,
  TrendingUp,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import {AnalyticsDashboard} from './components/AnalyticsDashboard';
import {MultiScreenGrid} from './components/MultiScreenGrid';
import {SettingsAndPdfPanel} from './components/SettingsAndPdfPanel';
import {SpikeAlertsPanel} from './components/SpikeAlertsPanel';
import {TrendsAndApiHub} from './components/TrendsAndApiHub';
import {
  AutoReloadConfig,
  ConnectorStatus,
  ContentItem,
  NavSection,
  PlatformId,
  PlatformSummary,
  SpikeAlert,
  SpikeRuleConfig,
  SyncClockState,
  TimeSeriesPoint,
  TrendSignal,
} from './types';
import {formatNumber, PLATFORM_LABELS} from './utils/formatters';
import {generateAdministrativePdfReport} from './utils/pdfReport';

const ADMIN_AVATAR = '/src/assets/images/avatar_admin_ops_1796044607270.jpg';
const SAMPLE_THUMBNAILS: Record<PlatformId, string> = {
  youtube_shorts: '/src/assets/images/thumb_tech_review_1796044607007.jpg',
  facebook_reels: '/src/assets/images/thumb_culinary_street_1796044606396.jpg',
  tiktok: '/src/assets/images/thumb_culinary_street_1796044606396.jpg',
  instagram_reels: '/src/assets/images/thumb_urban_dance_1796044606715.jpg',
  threads: '/src/assets/images/thumb_tech_review_1796044607007.jpg',
  twitter_video: '/src/assets/images/thumb_urban_dance_1796044606715.jpg',
  instagram: '/src/assets/images/thumb_product_unbox_1796044606336.jpg',
};

const NAV_ITEMS: Array<{id: NavSection; label: string; icon: React.ComponentType<{className?: string}>}> = [
  {id: 'grid', label: 'Multi-Screen Grid', icon: Grid2x2},
  {id: 'analytics', label: 'Analitik Terpusat', icon: TrendingUp},
  {id: 'trends_api', label: 'Tren & API Pihak Ketiga', icon: Activity},
  {id: 'alerts', label: 'Notifikasi Lonjakan', icon: BellRing},
  {id: 'settings_pdf', label: 'Auto-Reload & PDF', icon: SlidersHorizontal},
];

const BREADCRUMB_TITLES: Record<NavSection, string> = {
  grid: 'Multi-Screen Player (1.000 – 10.000 Layar)',
  analytics: 'Analitik Performa Terpusat',
  trends_api: 'Pemantauan Tren Real-Time & Integrasi API',
  alerts: 'Sistem Notifikasi Lonjakan Otomatis',
  settings_pdf: 'Resiliensi Auto-Reload & Ekspor Laporan PDF',
};

function playSubtleAlertTone() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as {webkitAudioContext: typeof AudioContext}).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(660, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.14);
    gain.gain.setValueAtTime(0.06, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.25);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.26);
  } catch {
    // Ignore autoplay restriction
  }
}

export default function App() {
  const [activeNav, setActiveNav] = useState<NavSection>('grid');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    const saved = localStorage.getItem('gridpulse_theme');
    return saved === 'dark';
  });

  // 1,000 - 10,000 Screen count
  const [screenCount, setScreenCount] = useState<number>(() => {
    const saved = Number(localStorage.getItem('gridpulse_screen_count'));
    if (!Number.isNaN(saved) && saved >= 1000 && saved <= 10000) return saved;
    return 1000;
  });

  // Synchronized Master Clock
  const [syncClock, setSyncClock] = useState<SyncClockState>({
    isPlaying: true,
    playbackRate: 1,
    basePositionSec: 0,
    updatedAtMs: Date.now(),
    loop: true,
    muted: true,
    syncLock: true,
  });

  // Live SSE State
  const [contentItems, setContentItems] = useState<ContentItem[]>([]);
  const [trendSignals, setTrendSignals] = useState<TrendSignal[]>([]);
  const [spikeAlerts, setSpikeAlerts] = useState<SpikeAlert[]>([]);
  const [timeSeries, setTimeSeries] = useState<TimeSeriesPoint[]>([]);
  const [connectors, setConnectors] = useState<ConnectorStatus[]>([]);
  const [loadingInitial, setLoadingInitial] = useState(true);

  // Focused content from Analytics or Alert -> Grid
  const [focusedContentId, setFocusedContentId] = useState<string | null>(null);

  // Spike rule & toast state
  const [spikeRuleConfig, setSpikeRuleConfig] = useState<SpikeRuleConfig>({
    enabled: true,
    growthThresholdPct: 150,
    minVelocityPerMin: 2000,
    soundEnabled: false,
  });
  const [toastAlert, setToastAlert] = useState<SpikeAlert | null>(null);
  const lastAutoSpikeRef = useRef<Record<string, number>>({});

  // Auto-Reload on internet outage + manual timer setting
  const [autoReloadConfig, setAutoReloadConfig] = useState<AutoReloadConfig>(() => {
    try {
      const raw = localStorage.getItem('gridpulse_autoreload');
      if (raw) return JSON.parse(raw) as AutoReloadConfig;
    } catch {
      // fallback
    }
    return {
      enabled: true,
      intervalSeconds: 15,
      mode: 'screens_only',
      autoRecoverOnReconnect: true,
    };
  });

  const [browserOffline, setBrowserOffline] = useState<boolean>(() => !navigator.onLine);
  const [heartbeatFailed, setHeartbeatFailed] = useState<boolean>(false);
  const [simulatedOffline, setSimulatedOffline] = useState<boolean>(false);
  const [countdownSeconds, setCountdownSeconds] = useState<number | null>(null);
  const [reloadGeneration, setReloadGeneration] = useState<number>(1);
  const [reloadHistory, setReloadHistory] = useState<
    Array<{at: string; reason: string; mode: string}>
  >([]);

  const isOffline = browserOffline || heartbeatFailed || simulatedOffline;

  // Sync dark mode class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) root.classList.add('dark');
    else root.classList.remove('dark');
    localStorage.setItem('gridpulse_theme', darkMode ? 'dark' : 'light');
  }, [darkMode]);

  useEffect(() => {
    localStorage.setItem('gridpulse_screen_count', String(screenCount));
  }, [screenCount]);

  useEffect(() => {
    localStorage.setItem('gridpulse_autoreload', JSON.stringify(autoReloadConfig));
  }, [autoReloadConfig]);

  // Cross-tab BroadcastChannel playback sync
  const broadcastRef = useRef<BroadcastChannel | null>(null);
  useEffect(() => {
    if (typeof BroadcastChannel === 'undefined') return;
    const channel = new BroadcastChannel('gridpulse-sync-v1');
    broadcastRef.current = channel;
    channel.onmessage = (event) => {
      const msg = event.data as {type?: string; clock?: SyncClockState};
      if (msg.type === 'sync_clock' && msg.clock) {
        setSyncClock(msg.clock);
      }
    };
    return () => {
      channel.close();
      broadcastRef.current = null;
    };
  }, []);

  const updateSyncClock = useCallback((updater: (prev: SyncClockState) => SyncClockState) => {
    setSyncClock((prev) => {
      const next = updater(prev);
      if (next.syncLock && broadcastRef.current) {
        broadcastRef.current.postMessage({type: 'sync_clock', clock: next});
      }
      return next;
    });
  }, []);

  // Fetch connectors status
  const refreshConnectors = useCallback(async () => {
    try {
      const res = await fetch('/api/integrations/status');
      if (!res.ok) return;
      const data = (await res.json()) as {connectors: ConnectorStatus[]};
      setConnectors(data.connectors || []);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    refreshConnectors();
  }, [refreshConnectors]);

  // Real-time SSE connection
  useEffect(() => {
    if (isOffline) return;
    const es = new EventSource('/api/trends/stream');

    es.addEventListener('init', (evt) => {
      try {
        const data = JSON.parse((evt as MessageEvent).data) as {
          contentItems: ContentItem[];
          trendSignals: TrendSignal[];
          spikeAlerts: SpikeAlert[];
          timeSeries: TimeSeriesPoint[];
        };
        setContentItems((prev) => {
          const customOnes = prev.filter((p) => p.id.startsWith('cnt-custom-') || p.id.startsWith('cnt-trend-'));
          return [...customOnes, ...data.contentItems];
        });
        setTrendSignals(data.trendSignals);
        setSpikeAlerts(data.spikeAlerts);
        setTimeSeries(data.timeSeries);
        setLoadingInitial(false);
      } catch {
        // ignore parse error
      }
    });

    es.addEventListener('tick', (evt) => {
      try {
        const data = JSON.parse((evt as MessageEvent).data) as {
          contentItems: ContentItem[];
          trendSignals: TrendSignal[];
          latestPoint: TimeSeriesPoint;
        };
        setContentItems((prev) => {
          const customOnes = prev.filter((p) => p.id.startsWith('cnt-custom-') || p.id.startsWith('cnt-trend-'));
          return [...customOnes, ...data.contentItems];
        });
        setTrendSignals(data.trendSignals);
        setTimeSeries((prev) => [...prev.slice(-29), data.latestPoint]);
      } catch {
        // ignore
      }
    });

    es.addEventListener('spike', (evt) => {
      try {
        const spike = JSON.parse((evt as MessageEvent).data) as SpikeAlert;
        setSpikeAlerts((prev) => [spike, ...prev.slice(0, 39)]);
        setToastAlert(spike);
        if (spikeRuleConfig.soundEnabled) playSubtleAlertTone();
      } catch {
        // ignore
      }
    });

    return () => {
      es.close();
    };
  }, [isOffline, reloadGeneration, spikeRuleConfig.soundEnabled]);

  // Automatic rule-based spike evaluation on incoming content ticks
  useEffect(() => {
    if (!spikeRuleConfig.enabled || contentItems.length === 0) return;
    const now = Date.now();
    for (const item of contentItems) {
      if (
        item.growthDeltaPct >= spikeRuleConfig.growthThresholdPct &&
        item.velocityPerMin >= spikeRuleConfig.minVelocityPerMin
      ) {
        const lastTriggered = lastAutoSpikeRef.current[item.id] ?? 0;
        if (now - lastTriggered > 90_000) {
          lastAutoSpikeRef.current[item.id] = now;
          const autoSpike: SpikeAlert = {
            id: `spk-auto-${item.id}-${now}`,
            platform: item.platform,
            contentId: item.id,
            contentTitle: item.title,
            creator: item.creator,
            growthDeltaPct: item.growthDeltaPct,
            velocityPerMin: item.velocityPerMin,
            thresholdPct: spikeRuleConfig.growthThresholdPct,
            triggeredAt: new Date().toISOString(),
            read: false,
            severity:
              item.growthDeltaPct >= spikeRuleConfig.growthThresholdPct * 1.35
                ? 'critical'
                : 'elevated',
          };
          setSpikeAlerts((prev) => [autoSpike, ...prev.slice(0, 39)]);
          setToastAlert(autoSpike);
          if (spikeRuleConfig.soundEnabled) playSubtleAlertTone();
          break;
        }
      }
    }
  }, [contentItems, spikeRuleConfig]);

  // Auto-dismiss toast after 8 seconds
  useEffect(() => {
    if (!toastAlert) return;
    const timer = window.setTimeout(() => setToastAlert(null), 8000);
    return () => window.clearTimeout(timer);
  }, [toastAlert]);

  // Browser online/offline + server health heartbeat
  useEffect(() => {
    const onOnline = () => setBrowserOffline(false);
    const onOffline = () => setBrowserOffline(true);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);

    const checkHealth = async () => {
      if (!navigator.onLine) {
        setBrowserOffline(true);
        return;
      }
      try {
        const res = await fetch('/api/health', {cache: 'no-store'});
        setHeartbeatFailed(!res.ok);
      } catch {
        setHeartbeatFailed(true);
      }
    };

    const interval = window.setInterval(checkHealth, 10000);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      window.clearInterval(interval);
    };
  }, []);

  const executeReloadAction = useCallback(
    (reason: string) => {
      const timestamp = new Date().toLocaleTimeString('id-ID');
      setReloadHistory((prev) => [
        {
          at: timestamp,
          reason,
          mode:
            autoReloadConfig.mode === 'full_page'
              ? 'Reload Halaman Penuh'
              : 'Reload Layar & Stream',
        },
        ...prev.slice(0, 9),
      ]);

      if (autoReloadConfig.mode === 'full_page' && !simulatedOffline) {
        window.location.reload();
        return;
      }

      setSimulatedOffline(false);
      setHeartbeatFailed(false);
      setReloadGeneration((g) => g + 1);
      setCountdownSeconds(null);
    },
    [autoReloadConfig.mode, simulatedOffline],
  );

  // Auto-Reload countdown loop when offline
  useEffect(() => {
    if (!isOffline || !autoReloadConfig.enabled) {
      setCountdownSeconds(null);
      return;
    }

    setCountdownSeconds(autoReloadConfig.intervalSeconds);
    const timer = window.setInterval(() => {
      setCountdownSeconds((prev) => {
        if (prev === null) return null;
        if (prev <= 1) {
          window.clearInterval(timer);
          executeReloadAction('Auto-Reload Timer Gangguan Koneksi');
          return null;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [isOffline, autoReloadConfig.enabled, autoReloadConfig.intervalSeconds, executeReloadAction]);

  // Platform Summaries derived from contentItems + screenCount
  const platformSummaries: PlatformSummary[] = useMemo(() => {
    const platforms: PlatformId[] = [
      'youtube_shorts',
      'facebook_reels',
      'tiktok',
      'instagram_reels',
      'threads',
      'twitter_video',
      'instagram',
    ];
    const baseScreensPerPlatform = Math.floor(screenCount / platforms.length);
    const remainder = screenCount % platforms.length;

    return platforms.map((platform, idx) => {
      const items = contentItems.filter((c) => c.platform === platform);
      const totalViews = items.reduce((acc, c) => acc + c.views, 0);
      const avgRetentionPct =
        items.length > 0
          ? items.reduce((acc, c) => acc + c.retentionPct, 0) / items.length
          : 0;
      const avgEngagementPct =
        items.length > 0
          ? items.reduce((acc, c) => acc + c.engagementPct, 0) / items.length
          : 0;
      const velocityPerMin = items.reduce((acc, c) => acc + c.velocityPerMin, 0);
      const growthPct =
        items.length > 0
          ? items.reduce((acc, c) => acc + c.growthDeltaPct, 0) / items.length
          : 0;

      return {
        platform,
        label: PLATFORM_LABELS[platform],
        activeScreens: baseScreensPerPlatform + (idx < remainder ? 1 : 0),
        totalViews,
        avgRetentionPct,
        avgEngagementPct,
        velocityPerMin,
        growthPct,
      };
    });
  }, [contentItems, screenCount]);

  const unreadSpikesCount = useMemo(
    () => spikeAlerts.filter((a) => !a.read).length,
    [spikeAlerts],
  );

  const handleQuickExportPdf = () => {
    generateAdministrativePdfReport({
      title: 'Laporan Operasional Multi-Screen & Analitik Terpusat',
      periodLabel: 'Hari Ini — Real-Time Snapshot',
      operatorName: 'Direktorat Operasi Media',
      screenCount,
      includeExecutiveSummary: true,
      includePlatformMatrix: true,
      includeTopContent: true,
      includeSpikeAlerts: true,
      includeConnectivityStatus: true,
      platformSummaries,
      contentItems,
      spikeAlerts,
      autoReloadConfig,
      connectors,
    });
  };

  const handleFocusContentInGrid = (contentId: string) => {
    setFocusedContentId(contentId);
    setActiveNav('grid');
  };

  const handleTriggerSimulatedSpike = async (platform?: PlatformId) => {
    try {
      await fetch('/api/spikes/trigger', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          platform,
          thresholdPct: spikeRuleConfig.growthThresholdPct,
        }),
      });
    } catch {
      // ignore
    }
  };

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Mobile Sidebar Backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/60 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Left Workspace Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 flex flex-col justify-between transition-transform duration-200 lg:static lg:translate-x-0 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="p-5 space-y-6">
          <div className="flex items-center justify-between">
            <span className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0">
              GridPulse Studio
            </span>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              className="p-1.5 rounded-lg lg:hidden text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              aria-label="Tutup menu"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <nav className="space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeNav === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveNav(item.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <span className="flex items-center gap-2.5 truncate">
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.id === 'alerts' && unreadSpikesCount > 0 && (
                    <span
                      className={`font-mono tabular-nums text-[11px] font-semibold ${
                        isActive ? 'text-white' : 'text-red-600 dark:text-red-400'
                      }`}
                    >
                      {unreadSpikesCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Sidebar Footer: Screen Capacity & Operator Profile */}
        <div className="p-4 border-t border-slate-200 dark:border-slate-800 space-y-4">
          <div className="text-xs space-y-1">
            <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
              <span>Layar Terdaftar</span>
              <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-white">
                {formatNumber(screenCount)}
              </span>
            </div>
            <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
              <span>Timer Auto-Reload</span>
              <span className="font-mono tabular-nums font-medium text-slate-700 dark:text-slate-200">
                {autoReloadConfig.enabled ? `${autoReloadConfig.intervalSeconds}d` : 'Mati'}
              </span>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <img
                src={ADMIN_AVATAR}
                alt="Direktur Operasi Media"
                referrerPolicy="no-referrer"
                className="w-8 h-8 rounded-full object-cover shrink-0 bg-slate-200 dark:bg-slate-800"
              />
              <div className="min-w-0">
                <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                  Operasi Pusat
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                  Admin Broadcast
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setDarkMode((prev) => !prev)}
              className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 cursor-pointer shrink-0"
              aria-label="Ubah mode tampilan terang atau gelap"
            >
              {darkMode ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar Contract: Breadcrumb on left, Connectivity Status + Primary CTA on right */}
        <header className="sticky top-0 z-30 h-16 px-4 sm:px-6 border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur flex items-center justify-between gap-6">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="p-2 rounded-lg lg:hidden text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              aria-label="Buka navigasi"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-2 text-xs sm:text-sm min-w-0">
              <span className="text-slate-400 hidden sm:inline whitespace-nowrap shrink-0">
                Operasi
              </span>
              <span className="text-slate-300 dark:text-slate-700 hidden sm:inline">/</span>
              <h1 className="font-display font-semibold text-slate-900 dark:text-white truncate">
                {BREADCRUMB_TITLES[activeNav]}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setActiveNav('settings_pdf')}
              className={`hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                isOffline
                  ? 'border-red-500/50 bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300'
                  : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              {isOffline ? (
                <>
                  <WifiOff className="w-3.5 h-3.5" />
                  <span className="font-mono tabular-nums">
                    {countdownSeconds !== null
                      ? `Terputus · Reload ${countdownSeconds}d`
                      : 'Koneksi Terputus'}
                  </span>
                </>
              ) : (
                <>
                  <Wifi className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  <span>Online · Reload {autoReloadConfig.intervalSeconds}d</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleQuickExportPdf}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 hover:bg-slate-800 dark:hover:bg-slate-100 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FileDown className="w-3.5 h-3.5" />
              <span>Ekspor PDF</span>
            </button>
          </div>
        </header>

        {/* Auto-Reload Outage Recovery Banner */}
        {isOffline && (
          <div className="px-4 sm:px-6 py-3 bg-amber-50 dark:bg-amber-950/50 border-b border-amber-200 dark:border-amber-900 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2 text-amber-900 dark:text-amber-200">
              <WifiOff className="w-4 h-4 shrink-0" />
              <span>
                Gangguan koneksi internet terdeteksi.{' '}
                {autoReloadConfig.enabled && countdownSeconds !== null ? (
                  <>
                    Halaman & layar akan dimuat ulang otomatis dalam{' '}
                    <strong className="font-mono tabular-nums">{countdownSeconds} detik</strong>.
                  </>
                ) : (
                  'Auto-reload dalam mode manual.'
                )}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => executeReloadAction('Reload Manual Saat Gangguan')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-medium cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Reload Sekarang</span>
              </button>
              {simulatedOffline && (
                <button
                  type="button"
                  onClick={() => setSimulatedOffline(false)}
                  className="px-3 py-1.5 rounded-lg border border-amber-400 text-amber-900 dark:text-amber-200 font-medium cursor-pointer"
                >
                  Batalkan Simulasi
                </button>
              )}
            </div>
          </div>
        )}

        {/* Live Viral Spike Notification Toast */}
        {toastAlert && (
          <div className="fixed bottom-5 right-5 z-50 w-full max-w-sm rounded-xl border border-red-300 dark:border-red-900 bg-white dark:bg-slate-900 shadow-lg p-4 space-y-2.5">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-red-600 dark:text-red-400">
                <Flame className="w-4 h-4 shrink-0" />
                <span>Lonjakan Performa Terdeteksi</span>
              </div>
              <button
                type="button"
                onClick={() => setToastAlert(null)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs font-medium text-slate-900 dark:text-white leading-snug">
              {toastAlert.contentTitle}
            </p>
            <div className="flex items-center justify-between text-xs pt-1">
              <span className="font-mono tabular-nums text-slate-600 dark:text-slate-300">
                {PLATFORM_LABELS[toastAlert.platform]} · +{toastAlert.growthDeltaPct.toFixed(1)}%
              </span>
              <button
                type="button"
                onClick={() => {
                  handleFocusContentInGrid(toastAlert.contentId);
                  setToastAlert(null);
                }}
                className="text-blue-600 dark:text-blue-400 font-semibold hover:underline cursor-pointer"
              >
                Fokus di Grid
              </button>
            </div>
          </div>
        )}

        {/* Active Page Viewport */}
        <main className="flex-1 p-4 sm:p-6 max-w-[1600px] w-full mx-auto">
          {loadingInitial && contentItems.length === 0 ? (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 space-y-4">
              <div className="h-6 w-64 rounded bg-slate-200 dark:bg-slate-800 animate-pulse" />
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="h-32 rounded-lg bg-slate-100 dark:bg-slate-800 animate-pulse" />
                ))}
              </div>
            </div>
          ) : (
            <>
              {activeNav === 'grid' && (
                <MultiScreenGrid
                  screenCount={screenCount}
                  onScreenCountChange={(next) =>
                    setScreenCount(Math.min(10000, Math.max(1000, next)))
                  }
                  contentItems={contentItems}
                  onAddContentItem={(item) => setContentItems((prev) => [item, ...prev])}
                  syncClock={syncClock}
                  onUpdateSyncClock={updateSyncClock}
                  focusedContentId={focusedContentId}
                  onClearFocusedContent={() => setFocusedContentId(null)}
                  reloadGeneration={reloadGeneration}
                  isOffline={isOffline}
                  onTriggerManualScreenReload={() =>
                    executeReloadAction('Reload Manual Seluruh Layar')
                  }
                />
              )}

              {activeNav === 'analytics' && (
                <AnalyticsDashboard
                  platformSummaries={platformSummaries}
                  contentItems={contentItems}
                  timeSeries={timeSeries}
                  onFocusContentInGrid={handleFocusContentInGrid}
                  onExportPdfQuick={handleQuickExportPdf}
                />
              )}

              {activeNav === 'trends_api' && (
                <TrendsAndApiHub
                  trendSignals={trendSignals}
                  connectors={connectors}
                  onRefreshConnectors={refreshConnectors}
                  onAssignTrendToGrid={(item) => {
                    setContentItems((prev) => [item, ...prev]);
                    setFocusedContentId(item.id);
                    setActiveNav('grid');
                  }}
                  sampleThumbnails={SAMPLE_THUMBNAILS}
                />
              )}

              {activeNav === 'alerts' && (
                <SpikeAlertsPanel
                  alerts={spikeAlerts}
                  ruleConfig={spikeRuleConfig}
                  onUpdateRuleConfig={setSpikeRuleConfig}
                  onMarkRead={(id) =>
                    setSpikeAlerts((prev) =>
                      prev.map((a) => (a.id === id ? {...a, read: true} : a)),
                    )
                  }
                  onMarkAllRead={() =>
                    setSpikeAlerts((prev) => prev.map((a) => ({...a, read: true})))
                  }
                  onFocusContentInGrid={handleFocusContentInGrid}
                  onSimulateSpike={handleTriggerSimulatedSpike}
                />
              )}

              {activeNav === 'settings_pdf' && (
                <SettingsAndPdfPanel
                  autoReloadConfig={autoReloadConfig}
                  onUpdateAutoReloadConfig={setAutoReloadConfig}
                  isOffline={isOffline}
                  simulatedOffline={simulatedOffline}
                  onToggleSimulatedOffline={() => setSimulatedOffline((prev) => !prev)}
                  countdownSeconds={countdownSeconds}
                  reloadHistory={reloadHistory}
                  screenCount={screenCount}
                  platformSummaries={platformSummaries}
                  contentItems={contentItems}
                  spikeAlerts={spikeAlerts}
                  connectors={connectors}
                />
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
}
