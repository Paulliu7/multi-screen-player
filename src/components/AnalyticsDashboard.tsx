import React, {useMemo, useState} from 'react';
import {ArrowUpDown, Eye, Search, TrendingUp} from 'lucide-react';
import {ContentItem, PlatformId, PlatformSummary, TimeSeriesPoint} from '../types';
import {
  formatCompactNumber,
  formatNumber,
  PLATFORM_ACCENT_TEXT,
  PLATFORM_CHART_HEX,
  PLATFORM_LABELS,
} from '../utils/formatters';

interface AnalyticsDashboardProps {
  platformSummaries: PlatformSummary[];
  contentItems: ContentItem[];
  timeSeries: TimeSeriesPoint[];
  onFocusContentInGrid: (contentId: string) => void;
  onExportPdfQuick: () => void;
}

type SortKey = 'views' | 'retentionPct' | 'engagementPct' | 'velocityPerMin' | 'growthDeltaPct';

const PLATFORM_ORDER: PlatformId[] = [
  'youtube_shorts',
  'facebook_reels',
  'tiktok',
  'instagram_reels',
  'threads',
  'twitter_video',
  'instagram',
];

export const AnalyticsDashboard: React.FC<AnalyticsDashboardProps> = ({
  platformSummaries,
  contentItems,
  timeSeries,
  onFocusContentInGrid,
  onExportPdfQuick,
}) => {
  const [selectedPlatform, setSelectedPlatform] = useState<'all' | PlatformId>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [sortKey, setSortKey] = useState<SortKey>('views');
  const [sortAsc, setSortAsc] = useState(false);
  const [visibleSeries, setVisibleSeries] = useState<Record<PlatformId, boolean>>({
    youtube_shorts: true,
    facebook_reels: true,
    tiktok: true,
    instagram_reels: true,
    instagram: true,
    threads: true,
    twitter_video: true,
  });
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const filteredContent = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return contentItems
      .filter((c) => {
        if (selectedPlatform !== 'all' && c.platform !== selectedPlatform) return false;
        if (q && !c.title.toLowerCase().includes(q) && !c.creator.toLowerCase().includes(q)) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        const diff = a[sortKey] - b[sortKey];
        return sortAsc ? diff : -diff;
      });
  }, [contentItems, selectedPlatform, searchTerm, sortKey, sortAsc]);

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortAsc((prev) => !prev);
    } else {
      setSortKey(key);
      setSortAsc(false);
    }
  };

  // SVG Chart computations
  const chartWidth = 840;
  const chartHeight = 240;
  const padLeft = 48;
  const padRight = 16;
  const padTop = 16;
  const padBottom = 28;
  const innerW = chartWidth - padLeft - padRight;
  const innerH = chartHeight - padTop - padBottom;

  const maxChartVal = useMemo(() => {
    let maxV = 1000;
    for (const pt of timeSeries) {
      for (const p of PLATFORM_ORDER) {
        if (visibleSeries[p] && pt[p] > maxV) maxV = pt[p];
      }
    }
    return Math.ceil(maxV / 1000) * 1000;
  }, [timeSeries, visibleSeries]);

  const buildPolyline = (platform: PlatformId) => {
    if (timeSeries.length === 0) return '';
    return timeSeries
      .map((pt, idx) => {
        const x =
          padLeft +
          (timeSeries.length === 1 ? innerW / 2 : (idx / (timeSeries.length - 1)) * innerW);
        const y = padTop + innerH - (pt[platform] / maxChartVal) * innerH;
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
  };

  const hoveredPoint =
    hoveredIdx !== null && timeSeries[hoveredIdx]
      ? timeSeries[hoveredIdx]
      : timeSeries[timeSeries.length - 1];

  return (
    <div className="space-y-6">
      {/* 4-Column Platform KPI Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {platformSummaries.map((summary) => (
          <div
            key={summary.platform}
            className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3"
          >
            <div className="flex items-center justify-between text-xs">
              <span className={`font-semibold ${PLATFORM_ACCENT_TEXT[summary.platform]}`}>
                {summary.label}
              </span>
              <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
                {formatNumber(summary.activeScreens)} layar
              </span>
            </div>

            <div>
              <p className="text-2xl font-display font-bold font-mono tabular-nums text-slate-900 dark:text-white">
                {formatCompactNumber(summary.totalViews)}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Total tayangan terakumulasi
              </p>
            </div>

            <div className="pt-3 border-t border-slate-200 dark:border-slate-800 grid grid-cols-3 gap-2 text-xs">
              <div>
                <span className="text-slate-500 dark:text-slate-400 block">Retensi</span>
                <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100">
                  {summary.avgRetentionPct.toFixed(1)}%
                </span>
              </div>
              <div>
                <span className="text-slate-500 dark:text-slate-400 block">Engage</span>
                <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100">
                  {summary.avgEngagementPct.toFixed(1)}%
                </span>
              </div>
              <div>
                <span className="text-slate-500 dark:text-slate-400 block">Velocity</span>
                <span className="font-mono tabular-nums font-semibold text-emerald-600 dark:text-emerald-400">
                  {formatCompactNumber(summary.velocityPerMin)}/m
                </span>
              </div>
            </div>
          </div>
        ))}
      </section>

      {/* Multi-Platform Velocity Time-Series Chart */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Kecepatan Tayangan Real-Time Lintas Platform (Tayangan / Menit)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Diperbarui otomatis setiap 2,5 detik melalui aliran SSE terpusat
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {PLATFORM_ORDER.map((p) => {
              const active = visibleSeries[p];
              return (
                <button
                  key={p}
                  type="button"
                  onClick={() => setVisibleSeries((prev) => ({...prev, [p]: !prev[p]}))}
                  className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white'
                      : 'border-slate-200 dark:border-slate-800 text-slate-400 opacity-60'
                  }`}
                >
                  <span
                    className="w-2.5 h-2.5 rounded-xs shrink-0"
                    style={{backgroundColor: PLATFORM_CHART_HEX[p]}}
                  />
                  <span>{PLATFORM_LABELS[p]}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Interactive Readout Row */}
        {hoveredPoint && (
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-slate-600 dark:text-slate-300 pb-2 border-b border-slate-100 dark:border-slate-800">
            <span className="font-mono tabular-nums font-medium text-slate-900 dark:text-white">
              Waktu: {hoveredPoint.timestamp}
            </span>
            {PLATFORM_ORDER.map(
              (p) =>
                visibleSeries[p] && (
                  <span key={p} className="font-mono tabular-nums">
                    <span className={PLATFORM_ACCENT_TEXT[p]}>{PLATFORM_LABELS[p]}:</span>{' '}
                    <strong className="text-slate-900 dark:text-white">
                      {formatNumber(hoveredPoint[p])}/mnt
                    </strong>
                  </span>
                ),
            )}
          </div>
        )}

        <div className="w-full overflow-x-auto">
          <svg
            viewBox={`0 0 ${chartWidth} ${chartHeight}`}
            className="w-full min-w-[560px] h-60 select-none"
            onMouseLeave={() => setHoveredIdx(null)}
          >
            {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
              const y = padTop + innerH - ratio * innerH;
              const val = Math.round(ratio * maxChartVal);
              return (
                <g key={ratio}>
                  <line
                    x1={padLeft}
                    y1={y}
                    x2={chartWidth - padRight}
                    y2={y}
                    stroke="currentColor"
                    className="text-slate-200 dark:text-slate-800"
                    strokeDasharray="3 3"
                  />
                  <text
                    x={padLeft - 8}
                    y={y + 4}
                    textAnchor="end"
                    className="fill-slate-400 text-[10px] font-mono tabular-nums"
                  >
                    {formatCompactNumber(val)}
                  </text>
                </g>
              );
            })}

            {PLATFORM_ORDER.map(
              (p) =>
                visibleSeries[p] &&
                timeSeries.length > 0 && (
                  <polyline
                    key={p}
                    fill="none"
                    stroke={PLATFORM_CHART_HEX[p]}
                    strokeWidth={2.2}
                    strokeLinejoin="round"
                    strokeLinecap="round"
                    points={buildPolyline(p)}
                  />
                ),
            )}

            {/* Hover hit zones */}
            {timeSeries.map((pt, idx) => {
              const x =
                padLeft +
                (timeSeries.length === 1 ? innerW / 2 : (idx / (timeSeries.length - 1)) * innerW);
              const showLabel =
                idx === 0 ||
                idx === timeSeries.length - 1 ||
                idx % Math.max(1, Math.floor(timeSeries.length / 5)) === 0;
              return (
                <g key={`${pt.timestamp}-${idx}`}>
                  {hoveredIdx === idx && (
                    <line
                      x1={x}
                      y1={padTop}
                      x2={x}
                      y2={padTop + innerH}
                      stroke="currentColor"
                      className="text-slate-400 dark:text-slate-600"
                      strokeWidth={1}
                    />
                  )}
                  <rect
                    x={x - innerW / Math.max(2, timeSeries.length * 2)}
                    y={padTop}
                    width={innerW / Math.max(1, timeSeries.length)}
                    height={innerH}
                    fill="transparent"
                    onMouseEnter={() => setHoveredIdx(idx)}
                  />
                  {showLabel && (
                    <text
                      x={x}
                      y={chartHeight - 6}
                      textAnchor="middle"
                      className="fill-slate-400 text-[10px] font-mono tabular-nums"
                    >
                      {pt.timestamp}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
        </div>
      </section>

      {/* Centralized Deep Content Performance Table */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-slate-800 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Matriks Performa Konten Terpusat
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Perbandingan metrik retensi, interaksi, dan lonjakan pertumbuhan setiap video
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Cari judul atau kreator..."
                className="pl-8 pr-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-slate-100"
              />
            </div>

            <select
              value={selectedPlatform}
              onChange={(e) => setSelectedPlatform(e.target.value as 'all' | PlatformId)}
              className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-medium text-slate-800 dark:text-slate-100"
            >
              <option value="all">Semua Platform</option>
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
              onClick={onExportPdfQuick}
              className="px-3 py-1.5 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-medium hover:bg-slate-800 dark:hover:bg-slate-100 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Ekspor Tabel ke PDF
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 text-xs font-medium text-slate-600 dark:text-slate-300">
                <th className="py-3 px-4">Konten & Kreator</th>
                <th className="py-3 px-4">Platform</th>
                <th className="py-3 px-4 text-right">
                  <button
                    type="button"
                    onClick={() => handleSort('views')}
                    className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                  >
                    <span>Tayangan</span>
                    <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-3 px-4 text-right">
                  <button
                    type="button"
                    onClick={() => handleSort('retentionPct')}
                    className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                  >
                    <span>Retensi</span>
                    <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-3 px-4 text-right">
                  <button
                    type="button"
                    onClick={() => handleSort('engagementPct')}
                    className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                  >
                    <span>Engagement</span>
                    <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-3 px-4 text-right">
                  <button
                    type="button"
                    onClick={() => handleSort('velocityPerMin')}
                    className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                  >
                    <span>Velocity</span>
                    <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-3 px-4 text-right">
                  <button
                    type="button"
                    onClick={() => handleSort('growthDeltaPct')}
                    className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                  >
                    <span>Lonjakan</span>
                    <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-3 px-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-xs">
              {filteredContent.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-500 dark:text-slate-400">
                    Tidak ada konten yang sesuai dengan kriteria filter.
                  </td>
                </tr>
              ) : (
                filteredContent.map((item) => (
                  <tr
                    key={item.id}
                    className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="py-3 px-4 max-w-xs">
                      <div className="flex items-center gap-3">
                        <img
                          src={item.thumbnail}
                          alt={item.title}
                          referrerPolicy="no-referrer"
                          className="w-8 h-12 rounded object-cover shrink-0 bg-slate-200 dark:bg-slate-800"
                        />
                        <div className="min-w-0">
                          <p className="font-medium text-slate-900 dark:text-white truncate">
                            {item.title}
                          </p>
                          <p className="text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                            {item.creator} · {formatNumber(item.likes)} suka ·{' '}
                            {formatNumber(item.shares)} bagikan
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span className={`font-semibold ${PLATFORM_ACCENT_TEXT[item.platform]}`}>
                        {PLATFORM_LABELS[item.platform]}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums font-medium text-slate-900 dark:text-slate-100">
                      {formatNumber(item.views)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700 dark:text-slate-200">
                      {item.retentionPct.toFixed(1)}%
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700 dark:text-slate-200">
                      {item.engagementPct.toFixed(1)}%
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700 dark:text-slate-200">
                      {formatNumber(item.velocityPerMin)}/mnt
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold">
                      <span
                        className={
                          item.growthDeltaPct >= 150
                            ? 'text-red-600 dark:text-red-400'
                            : 'text-emerald-600 dark:text-emerald-400'
                        }
                      >
                        <TrendingUp className="w-3 h-3 inline mr-1" />
                        +{item.growthDeltaPct.toFixed(1)}%
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onFocusContentInGrid(item.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-medium cursor-pointer"
                      >
                        <Eye className="w-3 h-3" />
                        <span>Fokus Grid</span>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
