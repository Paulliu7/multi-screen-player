import React, {useState} from 'react';
import {Activity, CheckCircle2, Globe, Play, RefreshCw, Server, Webhook} from 'lucide-react';
import {ConnectorStatus, ContentItem, TrendSignal} from '../types';
import {
  formatNumber,
  formatRelativeTime,
  PLATFORM_ACCENT_TEXT,
  PLATFORM_LABELS,
} from '../utils/formatters';

interface TrendsAndApiHubProps {
  trendSignals: TrendSignal[];
  connectors: ConnectorStatus[];
  onRefreshConnectors: () => Promise<void>;
  onAssignTrendToGrid: (item: ContentItem) => void;
  sampleThumbnails: Record<string, string>;
}

interface ProxyTestResult {
  ok: boolean;
  status?: number;
  latencyMs: number;
  contentType?: string;
  preview?: unknown;
  error?: string;
}

const SAMPLE_PUBLIC_ENDPOINTS = [
  {
    label: 'YouTube oEmbed Public API',
    url: 'https://www.youtube.com/oembed?url=https://www.youtube.com/shorts/aqz-KE-bpKQ&format=json',
  },
  {
    label: 'JSONPlaceholder Live Telemetry Sample',
    url: 'https://jsonplaceholder.typicode.com/posts/1',
  },
];

export const TrendsAndApiHub: React.FC<TrendsAndApiHubProps> = ({
  trendSignals,
  connectors,
  onRefreshConnectors,
  onAssignTrendToGrid,
  sampleThumbnails,
}) => {
  const [endpointUrl, setEndpointUrl] = useState(SAMPLE_PUBLIC_ENDPOINTS[0].url);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<ProxyTestResult | null>(null);
  const [refreshingConn, setRefreshingConn] = useState(false);

  const handleTestEndpoint = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!endpointUrl.trim()) return;
    setTesting(true);
    setTestResult(null);
    try {
      const res = await fetch('/api/integrations/test', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({endpointUrl: endpointUrl.trim()}),
      });
      const json = (await res.json()) as ProxyTestResult;
      setTestResult(json);
    } catch (err) {
      setTestResult({
        ok: false,
        latencyMs: 0,
        error: err instanceof Error ? err.message : 'Gagal terhubung ke proxy server.',
      });
    } finally {
      setTesting(false);
    }
  };

  const handleRefresh = async () => {
    setRefreshingConn(true);
    await onRefreshConnectors();
    setRefreshingConn(false);
  };

  const handleDeployTrend = (trend: TrendSignal) => {
    const newItem: ContentItem = {
      id: `cnt-trend-${trend.id}-${Date.now()}`,
      title: trend.topic,
      creator: trend.hashtag,
      platform: trend.platform,
      url: trend.sampleUrl,
      thumbnail: sampleThumbnails[trend.platform] || sampleThumbnails.youtube_shorts,
      durationSec: 40,
      views: trend.velocityPerMin * 42,
      likes: trend.velocityPerMin * 4,
      comments: Math.round(trend.velocityPerMin * 0.25),
      shares: Math.round(trend.velocityPerMin * 0.6),
      retentionPct: 85.4,
      engagementPct: 12.8,
      velocityPerMin: trend.velocityPerMin,
      growthDeltaPct: trend.growthPct,
      updatedAt: new Date().toISOString(),
    };
    onAssignTrendToGrid(newItem);
  };

  return (
    <div className="space-y-6">
      {/* Real-Time Trend Stream */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Pemantauan Tren Real-Time Lintas Platform
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Topik dan tagar dengan akselerasi tayangan tertinggi dari aliran API langsung
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400">
            <Activity className="w-3.5 h-3.5" />
            <span>Aliran SSE Aktif</span>
          </span>
        </div>

        <div className="divide-y divide-slate-200 dark:divide-slate-800">
          {trendSignals.map((trend) => (
            <div
              key={trend.id}
              className="p-4 sm:px-5 flex flex-col md:flex-row md:items-center md:justify-between gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
            >
              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className={`font-semibold ${PLATFORM_ACCENT_TEXT[trend.platform]}`}>
                    {PLATFORM_LABELS[trend.platform]}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono text-slate-600 dark:text-slate-300">
                    {trend.hashtag}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="text-slate-500 dark:text-slate-400">
                    Wilayah {trend.region}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="text-slate-500 dark:text-slate-400">
                    {formatRelativeTime(trend.detectedAt)}
                  </span>
                </div>
                <p className="text-sm font-medium text-slate-900 dark:text-white truncate">
                  {trend.topic}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-4 shrink-0">
                <div className="text-right">
                  <p className="text-xs font-mono tabular-nums font-semibold text-slate-900 dark:text-white">
                    {formatNumber(trend.velocityPerMin)} / menit
                  </p>
                  <p className="text-xs font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
                    +{trend.growthPct.toFixed(1)}% pertumbuhan
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => handleDeployTrend(trend)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5" />
                  <span>Putar di Grid</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Third-Party API Connectors & Live Proxy Tester */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <div className="xl:col-span-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                Konektor API Platform & Pihak Ketiga
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Kredensial rahasia dikelola aman melalui environment server (proxy `/api/*`)
              </p>
            </div>
            <button
              type="button"
              onClick={handleRefresh}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshingConn ? 'animate-spin' : ''}`} />
              <span>Segarkan</span>
            </button>
          </div>

          <div className="divide-y divide-slate-200 dark:divide-slate-800">
            {connectors.map((conn) => (
              <div key={conn.id} className="py-3.5 flex items-start justify-between gap-3">
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2 text-xs">
                    <Server className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                    <span className="font-semibold text-slate-900 dark:text-white truncate">
                      {conn.name}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {conn.provider} · <span className="font-mono">{conn.endpointHint}</span>
                  </p>
                </div>

                <div className="text-right shrink-0">
                  <span
                    className={`text-xs font-medium ${
                      conn.configured
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-amber-600 dark:text-amber-400'
                    }`}
                  >
                    {conn.configured ? 'Terhubung (Env API)' : 'Mode Publik / Proxy'}
                  </span>
                  {conn.latencyMs !== null && (
                    <p className="text-[11px] font-mono tabular-nums text-slate-400 mt-0.5">
                      {conn.latencyMs} ms
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Live 3rd-Party Endpoint Proxy Tester */}
        <div className="xl:col-span-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">
              Uji Endpoint Analitik Pihak Ketiga (Server Proxy)
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Verifikasi konektivitas, latensi, dan skema respons JSON dari endpoint analitik eksternal atau webhook publik
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {SAMPLE_PUBLIC_ENDPOINTS.map((sample) => (
              <button
                key={sample.label}
                type="button"
                onClick={() => setEndpointUrl(sample.url)}
                className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                {sample.label}
              </button>
            ))}
          </div>

          <form onSubmit={handleTestEndpoint} className="flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1">
              <Globe className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="url"
                value={endpointUrl}
                onChange={(e) => setEndpointUrl(e.target.value)}
                placeholder="https://api.analitik-anda.com/v1/metrics"
                className="w-full pl-8 pr-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-mono text-slate-900 dark:text-slate-100"
              />
            </div>
            <button
              type="submit"
              disabled={testing || !endpointUrl.trim()}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-medium hover:bg-slate-800 dark:hover:bg-slate-100 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Webhook className="w-3.5 h-3.5" />
              <span>{testing ? 'Menguji...' : 'Uji Koneksi API'}</span>
            </button>
          </form>

          {testResult && (
            <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-3.5 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span
                  className={`inline-flex items-center gap-1.5 font-semibold ${
                    testResult.ok
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-red-600 dark:text-red-400'
                  }`}
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>
                    {testResult.ok
                      ? `HTTP ${testResult.status} OK`
                      : `Gagal (${testResult.status || 'Network Error'})`}
                  </span>
                </span>
                <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
                  Latensi: {testResult.latencyMs} ms
                  {testResult.contentType ? ` · ${testResult.contentType.split(';')[0]}` : ''}
                </span>
              </div>

              {testResult.error ? (
                <p className="text-xs text-red-600 dark:text-red-400">{testResult.error}</p>
              ) : (
                <pre className="text-[11px] font-mono text-slate-700 dark:text-slate-300 overflow-x-auto max-h-48 leading-relaxed">
                  {typeof testResult.preview === 'string'
                    ? testResult.preview
                    : JSON.stringify(testResult.preview, null, 2)}
                </pre>
              )}
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
