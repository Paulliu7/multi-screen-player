import React, {useState} from 'react';
import {Check, FileDown, RefreshCw, ShieldAlert, Wifi, WifiOff} from 'lucide-react';
import {
  AutoReloadConfig,
  ConnectorStatus,
  ContentItem,
  PlatformSummary,
  SpikeAlert,
} from '../types';
import {formatNumber} from '../utils/formatters';
import {generateAdministrativePdfReport} from '../utils/pdfReport';

interface SettingsAndPdfPanelProps {
  autoReloadConfig: AutoReloadConfig;
  onUpdateAutoReloadConfig: (updater: (prev: AutoReloadConfig) => AutoReloadConfig) => void;
  isOffline: boolean;
  simulatedOffline: boolean;
  onToggleSimulatedOffline: () => void;
  countdownSeconds: number | null;
  reloadHistory: Array<{at: string; reason: string; mode: string}>;
  screenCount: number;
  platformSummaries: PlatformSummary[];
  contentItems: ContentItem[];
  spikeAlerts: SpikeAlert[];
  connectors: ConnectorStatus[];
}

const TIMER_PRESETS = [5, 10, 15, 30, 60, 120];

export const SettingsAndPdfPanel: React.FC<SettingsAndPdfPanelProps> = ({
  autoReloadConfig,
  onUpdateAutoReloadConfig,
  isOffline,
  simulatedOffline,
  onToggleSimulatedOffline,
  countdownSeconds,
  reloadHistory,
  screenCount,
  platformSummaries,
  contentItems,
  spikeAlerts,
  connectors,
}) => {
  const [reportTitle, setReportTitle] = useState(
    'Laporan Operasional Multi-Screen & Analitik Terpusat',
  );
  const [periodLabel, setPeriodLabel] = useState('Hari Ini — Real-Time Snapshot');
  const [operatorName, setOperatorName] = useState('Direktorat Operasi Media');
  const [sections, setSections] = useState({
    includeExecutiveSummary: true,
    includePlatformMatrix: true,
    includeTopContent: true,
    includeSpikeAlerts: true,
    includeConnectivityStatus: true,
  });
  const [lastExportedFile, setLastExportedFile] = useState<string | null>(null);

  const handleGeneratePdf = (e: React.FormEvent) => {
    e.preventDefault();
    const filename = generateAdministrativePdfReport({
      title: reportTitle,
      periodLabel,
      operatorName,
      screenCount,
      ...sections,
      platformSummaries,
      contentItems,
      spikeAlerts,
      autoReloadConfig,
      connectors,
    });
    setLastExportedFile(filename);
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
      {/* Left Column: Auto-Reload Connection Resilience Settings */}
      <section className="xl:col-span-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-5">
        <div className="flex items-start justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Auto-Reload Gangguan Koneksi Internet
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Memuat ulang layar atau halaman secara otomatis saat koneksi terputus atau pulih kembali
            </p>
          </div>

          <button
            type="button"
            onClick={() =>
              onUpdateAutoReloadConfig((prev) => ({...prev, enabled: !prev.enabled}))
            }
            className={`px-3 py-1.5 rounded-lg border text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
              autoReloadConfig.enabled
                ? 'border-emerald-600/40 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300'
                : 'border-slate-200 dark:border-slate-700 text-slate-500'
            }`}
          >
            {autoReloadConfig.enabled ? 'Auto-Reload Aktif' : 'Nonaktif'}
          </button>
        </div>

        {/* Manual Reload Timer Setting */}
        <div className="space-y-3">
          <div className="flex items-center justify-between text-xs">
            <label className="font-medium text-slate-700 dark:text-slate-200">
              Setting Waktu Reload Manual (Detik)
            </label>
            <span className="font-mono tabular-nums font-semibold text-blue-600 dark:text-blue-400">
              {autoReloadConfig.intervalSeconds} detik
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {TIMER_PRESETS.map((sec) => (
              <button
                key={sec}
                type="button"
                onClick={() =>
                  onUpdateAutoReloadConfig((prev) => ({...prev, intervalSeconds: sec}))
                }
                className={`px-3 py-1.5 rounded-lg border text-xs font-mono tabular-nums font-medium cursor-pointer ${
                  autoReloadConfig.intervalSeconds === sec
                    ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300'
                    : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                }`}
              >
                {sec}d
              </button>
            ))}
          </div>

          <div className="flex items-center gap-3">
            <input
              type="range"
              min={3}
              max={300}
              step={1}
              value={autoReloadConfig.intervalSeconds}
              onChange={(e) =>
                onUpdateAutoReloadConfig((prev) => ({
                  ...prev,
                  intervalSeconds: Math.min(300, Math.max(3, Number(e.target.value))),
                }))
              }
              className="flex-1 accent-blue-600 cursor-pointer"
            />
            <input
              type="number"
              min={3}
              max={300}
              value={autoReloadConfig.intervalSeconds}
              onChange={(e) =>
                onUpdateAutoReloadConfig((prev) => ({
                  ...prev,
                  intervalSeconds: Math.min(300, Math.max(3, Number(e.target.value) || 3)),
                }))
              }
              className="w-20 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-mono tabular-nums text-slate-900 dark:text-slate-100"
            />
          </div>
        </div>

        {/* Reload Behavior Mode */}
        <div className="space-y-2 pt-2 border-t border-slate-200 dark:border-slate-800">
          <label className="block text-xs font-medium text-slate-700 dark:text-slate-200">
            Perilaku Eksekusi Saat Timer Tercapai
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() =>
                onUpdateAutoReloadConfig((prev) => ({...prev, mode: 'screens_only'}))
              }
              className={`p-3 rounded-lg border text-left transition-colors cursor-pointer ${
                autoReloadConfig.mode === 'screens_only'
                  ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/30'
                  : 'border-slate-200 dark:border-slate-700'
              }`}
            >
              <p className="text-xs font-semibold text-slate-900 dark:text-white">
                Reload Semua Layar & Stream
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                Menyegarkan iframe video, SSE, dan grid tanpa menutup sesi dashboard.
              </p>
            </button>

            <button
              type="button"
              onClick={() =>
                onUpdateAutoReloadConfig((prev) => ({...prev, mode: 'full_page'}))
              }
              className={`p-3 rounded-lg border text-left transition-colors cursor-pointer ${
                autoReloadConfig.mode === 'full_page'
                  ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/30'
                  : 'border-slate-200 dark:border-slate-700'
              }`}
            >
              <p className="text-xs font-semibold text-slate-900 dark:text-white">
                Reload Penuh Halaman Browser
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                Menjalankan muat ulang halaman penuh untuk pemulihan total.
              </p>
            </button>
          </div>
        </div>

        {/* Connectivity Diagnostic & Simulation */}
        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs">
              {isOffline ? (
                <WifiOff className="w-4 h-4 text-red-600 dark:text-red-400" />
              ) : (
                <Wifi className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              )}
              <span className="font-semibold text-slate-900 dark:text-white">
                {isOffline
                  ? simulatedOffline
                    ? 'Simulasi Gangguan Koneksi Aktif'
                    : 'Koneksi Internet Terputus'
                  : 'Koneksi Internet & Heartbeat Server Normal'}
              </span>
            </div>

            {countdownSeconds !== null && (
              <span className="font-mono tabular-nums text-xs font-semibold text-amber-600 dark:text-amber-400">
                Reload dalam {countdownSeconds}d
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={onToggleSimulatedOffline}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium cursor-pointer ${
              simulatedOffline
                ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                : 'border border-amber-500/50 bg-amber-50 dark:bg-amber-950/30 text-amber-800 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-950/50'
            }`}
          >
            {simulatedOffline ? (
              <>
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Pulihkan Koneksi Sekarang</span>
              </>
            ) : (
              <>
                <ShieldAlert className="w-3.5 h-3.5" />
                <span>Simulasi Gangguan Koneksi Internet</span>
              </>
            )}
          </button>

          {reloadHistory.length > 0 && (
            <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-1">
              <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Log Pemulihan Terakhir:
              </p>
              {reloadHistory.slice(0, 3).map((entry, idx) => (
                <p key={idx} className="text-[11px] font-mono text-slate-600 dark:text-slate-300">
                  [{entry.at}] {entry.reason} · {entry.mode}
                </p>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Right Column: Administrative Dashboard PDF Report Exporter */}
      <section className="xl:col-span-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-5">
        <div className="pb-4 border-b border-slate-200 dark:border-slate-800">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            Dashboard Administratif & Ekspor Laporan PDF
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Susun laporan resmi performa multi-platform, status {formatNumber(screenCount)} layar, dan log lonjakan viral ke format PDF
          </p>
        </div>

        <form onSubmit={handleGeneratePdf} className="space-y-4">
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-200">
              Judul Dokumen Laporan
            </label>
            <input
              type="text"
              value={reportTitle}
              onChange={(e) => setReportTitle(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-slate-100"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-200">
                Periode Pelaporan
              </label>
              <select
                value={periodLabel}
                onChange={(e) => setPeriodLabel(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-slate-100"
              >
                <option value="Hari Ini — Real-Time Snapshot">Hari Ini — Real-Time Snapshot</option>
                <option value="24 Jam Terakhir">24 Jam Terakhir</option>
                <option value="7 Hari Terakhir (Mingguan)">7 Hari Terakhir (Mingguan)</option>
                <option value="30 Hari Terakhir (Bulanan)">30 Hari Terakhir (Bulanan)</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-200">
                Penanggung Jawab / Unit
              </label>
              <input
                type="text"
                value={operatorName}
                onChange={(e) => setOperatorName(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>

          <div className="space-y-2 pt-2 border-t border-slate-200 dark:border-slate-800">
            <span className="block text-xs font-medium text-slate-700 dark:text-slate-200">
              Bagian yang Disertakan dalam PDF
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              {[
                {key: 'includeExecutiveSummary', label: '1. Ringkasan Eksekutif'},
                {key: 'includePlatformMatrix', label: '2. Matriks Per Platform'},
                {key: 'includeTopContent', label: '3. Tabel Performa Konten'},
                {key: 'includeSpikeAlerts', label: '4. Riwayat Notifikasi Lonjakan'},
                {key: 'includeConnectivityStatus', label: '5. Status Auto-Reload & API'},
              ].map((item) => {
                const k = item.key as keyof typeof sections;
                return (
                  <label
                    key={item.key}
                    className="flex items-center gap-2 p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/50"
                  >
                    <input
                      type="checkbox"
                      checked={sections[k]}
                      onChange={(e) =>
                        setSections((prev) => ({...prev, [k]: e.target.checked}))
                      }
                      className="accent-blue-600 rounded"
                    />
                    <span className="text-slate-800 dark:text-slate-200">{item.label}</span>
                  </label>
                );
              })}
            </div>
          </div>

          <div className="pt-3 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 dark:border-slate-800">
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Format: Dokumen A4 siap cetak ({contentItems.length} item konten)
            </span>
            <button
              type="submit"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FileDown className="w-4 h-4" />
              <span>Unduh Laporan PDF</span>
            </button>
          </div>

          {lastExportedFile && (
            <p className="text-xs text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
              <Check className="w-3.5 h-3.5" />
              <span>Berhasil mengekspor dokumen: {lastExportedFile}</span>
            </p>
          )}
        </form>
      </section>
    </div>
  );
};
