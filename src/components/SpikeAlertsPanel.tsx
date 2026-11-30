import React, {useState} from 'react';
import {BellRing, CheckCheck, Eye, Flame, Volume2, VolumeX, Zap} from 'lucide-react';
import {PlatformId, SpikeAlert, SpikeRuleConfig} from '../types';
import {
  formatNumber,
  formatRelativeTime,
  PLATFORM_ACCENT_TEXT,
  PLATFORM_LABELS,
} from '../utils/formatters';

interface SpikeAlertsPanelProps {
  alerts: SpikeAlert[];
  ruleConfig: SpikeRuleConfig;
  onUpdateRuleConfig: (updater: (prev: SpikeRuleConfig) => SpikeRuleConfig) => void;
  onMarkRead: (id: string) => void;
  onMarkAllRead: () => void;
  onFocusContentInGrid: (contentId: string) => void;
  onSimulateSpike: (platform?: PlatformId) => Promise<void>;
}

export const SpikeAlertsPanel: React.FC<SpikeAlertsPanelProps> = ({
  alerts,
  ruleConfig,
  onUpdateRuleConfig,
  onMarkRead,
  onMarkAllRead,
  onFocusContentInGrid,
  onSimulateSpike,
}) => {
  const [simulating, setSimulating] = useState(false);
  const [testPlatform, setTestPlatform] = useState<'random' | PlatformId>('random');

  const handleTestSpike = async () => {
    setSimulating(true);
    await onSimulateSpike(testPlatform === 'random' ? undefined : testPlatform);
    setSimulating(false);
  };

  const unreadCount = alerts.filter((a) => !a.read).length;

  return (
    <div className="space-y-6">
      {/* Detection Rules Configuration */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Aturan Deteksi Otomatis Lonjakan Performa
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Sistem memindai aliran telemetri setiap 2,5 detik dan memicu notifikasi instan saat ambang batas terlampaui
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={testPlatform}
              onChange={(e) => setTestPlatform(e.target.value as 'random' | PlatformId)}
              className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-medium text-slate-800 dark:text-slate-100"
            >
              <option value="random">Semua Platform (Acak)</option>
              <option value="youtube_shorts">YouTube Shorts</option>
              <option value="facebook_reels">Reels FB</option>
              <option value="tiktok">TikTok Video</option>
              <option value="instagram_reels">Instagram Reels</option>
              <option value="threads">Threads</option>
              <option value="twitter_video">Twitter / X Video</option>
              <option value="instagram">Instagram</option>
            </select>
            <button
              type="button"
              onClick={handleTestSpike}
              disabled={simulating}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Zap className="w-3.5 h-3.5" />
              <span>{simulating ? 'Memicu...' : 'Simulasi Lonjakan Viral'}</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="space-y-2">
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-200">
              Ambang Batas Lonjakan (%)
            </label>
            <div className="flex items-center gap-3">
              <input
                type="range"
                min={50}
                max={400}
                step={10}
                value={ruleConfig.growthThresholdPct}
                onChange={(e) =>
                  onUpdateRuleConfig((prev) => ({
                    ...prev,
                    growthThresholdPct: Number(e.target.value),
                  }))
                }
                className="flex-1 accent-blue-600 cursor-pointer"
              />
              <span className="font-mono tabular-nums text-sm font-semibold text-slate-900 dark:text-white w-16 text-right">
                +{ruleConfig.growthThresholdPct}%
              </span>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Notifikasi otomatis aktif jika pertumbuhan melebihi persentase ini.
            </p>
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-200">
              Minimum Velocity (Tayangan / Menit)
            </label>
            <input
              type="number"
              min={500}
              max={50000}
              step={250}
              value={ruleConfig.minVelocityPerMin}
              onChange={(e) =>
                onUpdateRuleConfig((prev) => ({
                  ...prev,
                  minVelocityPerMin: Math.max(500, Number(e.target.value) || 500),
                }))
              }
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-mono tabular-nums text-slate-900 dark:text-slate-100"
            />
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Mencegah notifikasi palsu dari konten bervolume kecil.
            </p>
          </div>

          <div className="space-y-3">
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-200">
              Status Sistem Notifikasi
            </label>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  onUpdateRuleConfig((prev) => ({...prev, enabled: !prev.enabled}))
                }
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-medium cursor-pointer ${
                  ruleConfig.enabled
                    ? 'border-emerald-600/40 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300'
                    : 'border-slate-200 dark:border-slate-700 text-slate-500'
                }`}
              >
                <BellRing className="w-3.5 h-3.5" />
                <span>{ruleConfig.enabled ? 'Pemantauan Aktif' : 'Pemantauan Dijeda'}</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  onUpdateRuleConfig((prev) => ({...prev, soundEnabled: !prev.soundEnabled}))
                }
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                {ruleConfig.soundEnabled ? (
                  <Volume2 className="w-3.5 h-3.5 text-blue-600" />
                ) : (
                  <VolumeX className="w-3.5 h-3.5 text-slate-400" />
                )}
                <span>{ruleConfig.soundEnabled ? 'Suara Aktif' : 'Suara Hening'}</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Alert Feed */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">
              Riwayat Notifikasi Lonjakan
            </h3>
            <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
              · {unreadCount} belum dibaca
            </span>
          </div>
          {unreadCount > 0 && (
            <button
              type="button"
              onClick={onMarkAllRead}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer"
            >
              <CheckCheck className="w-3.5 h-3.5" />
              <span>Tandai Semua Dibaca</span>
            </button>
          )}
        </div>

        <div className="divide-y divide-slate-200 dark:divide-slate-800">
          {alerts.length === 0 ? (
            <div className="py-12 text-center text-xs text-slate-500 dark:text-slate-400">
              Belum ada lonjakan performa yang melewati ambang batas.
            </div>
          ) : (
            alerts.map((alert) => (
              <div
                key={alert.id}
                className={`p-4 sm:px-5 flex flex-col md:flex-row md:items-center md:justify-between gap-3 transition-colors ${
                  alert.read ? 'opacity-75' : 'bg-red-50/40 dark:bg-red-950/15'
                }`}
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span
                      className={`inline-flex items-center gap-1 font-semibold ${
                        alert.severity === 'critical'
                          ? 'text-red-600 dark:text-red-400'
                          : 'text-amber-600 dark:text-amber-400'
                      }`}
                    >
                      <Flame className="w-3.5 h-3.5" />
                      <span>
                        {alert.severity === 'critical' ? 'Lonjakan Kritis' : 'Lonjakan Tinggi'}
                      </span>
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className={`font-semibold ${PLATFORM_ACCENT_TEXT[alert.platform]}`}>
                      {PLATFORM_LABELS[alert.platform]}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="text-slate-500 dark:text-slate-400">{alert.creator}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
                      {formatRelativeTime(alert.triggeredAt)}
                    </span>
                  </div>
                  <p className="text-sm font-medium text-slate-900 dark:text-white truncate">
                    {alert.contentTitle}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3 shrink-0">
                  <div className="text-right font-mono tabular-nums">
                    <p className="text-sm font-bold text-red-600 dark:text-red-400">
                      +{alert.growthDeltaPct.toFixed(1)}%
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {formatNumber(alert.velocityPerMin)} tayangan/mnt
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      onMarkRead(alert.id);
                      onFocusContentInGrid(alert.contentId);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-medium cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>Fokus di Grid</span>
                  </button>

                  {!alert.read && (
                    <button
                      type="button"
                      onClick={() => onMarkRead(alert.id)}
                      className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      Tandai Dibaca
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
};
