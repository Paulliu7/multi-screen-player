import 'dotenv/config';
import express from 'express';
import http from 'http';
import path from 'path';
import {fileURLToPath} from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

type PlatformId =
  | 'youtube_shorts'
  | 'facebook_reels'
  | 'tiktok'
  | 'instagram_reels'
  | 'instagram'
  | 'threads'
  | 'twitter_video';

interface ServerContentRecord {
  id: string;
  title: string;
  creator: string;
  platform: PlatformId;
  url: string;
  embedUrl?: string;
  videoId?: string;
  thumbnail: string;
  durationSec: number;
  views: number;
  likes: number;
  comments: number;
  shares: number;
  retentionPct: number;
  engagementPct: number;
  velocityPerMin: number;
  growthDeltaPct: number;
  updatedAt: string;
}

interface TrendRecord {
  id: string;
  topic: string;
  hashtag: string;
  platform: PlatformId;
  velocityPerMin: number;
  growthPct: number;
  sampleUrl: string;
  region: string;
  detectedAt: string;
}

interface SpikeRecord {
  id: string;
  platform: PlatformId;
  contentId: string;
  contentTitle: string;
  creator: string;
  growthDeltaPct: number;
  velocityPerMin: number;
  thresholdPct: number;
  triggeredAt: string;
  read: boolean;
  severity: 'elevated' | 'critical';
}

const THUMB_TECH = '/src/assets/images/thumb_tech_review_1796044607007.jpg';
const THUMB_FOOD = '/src/assets/images/thumb_culinary_street_1796044606396.jpg';
const THUMB_DANCE = '/src/assets/images/thumb_urban_dance_1796044606715.jpg';
const THUMB_PRODUCT = '/src/assets/images/thumb_product_unbox_1796044606336.jpg';

const contentItems: ServerContentRecord[] = [
  {
    id: 'cnt-yt-01',
    title: 'Uji Studio Headphone ANC 2026 — Perbandingan Mikrofon',
    creator: '@techinsights.id',
    platform: 'youtube_shorts',
    url: 'https://www.youtube.com/shorts/aqz-KE-bpKQ',
    embedUrl: 'https://www.youtube.com/embed/aqz-KE-bpKQ?enablejsapi=1&playsinline=1&rel=0',
    videoId: 'aqz-KE-bpKQ',
    thumbnail: THUMB_TECH,
    durationSec: 45,
    views: 1842900,
    likes: 164200,
    comments: 8420,
    shares: 19300,
    retentionPct: 84.6,
    engagementPct: 10.4,
    velocityPerMin: 4120,
    growthDeltaPct: 142.4,
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'cnt-fb-01',
    title: 'Demo Masak Cepat Wok Jalanan — Reels FB Live Clip',
    creator: 'Dapur Nusantara FB',
    platform: 'facebook_reels',
    url: 'https://www.facebook.com/reel/1029384756102938',
    thumbnail: THUMB_FOOD,
    durationSec: 42,
    views: 1524000,
    likes: 132000,
    comments: 6840,
    shares: 24100,
    retentionPct: 80.4,
    engagementPct: 10.7,
    velocityPerMin: 3680,
    growthDeltaPct: 131.5,
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'cnt-tt-01',
    title: 'Mie Wok Malam Pasar Lama — Teknik Api Tinggi',
    creator: '@dapurmalam',
    platform: 'tiktok',
    url: 'https://www.tiktok.com/@dapurmalam/video/739011223344',
    thumbnail: THUMB_FOOD,
    durationSec: 38,
    views: 2641000,
    likes: 289400,
    comments: 14120,
    shares: 48200,
    retentionPct: 89.2,
    engagementPct: 13.3,
    velocityPerMin: 6840,
    growthDeltaPct: 218.7,
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'cnt-reels-01',
    title: 'Koreografi Senja Rooftop — Transisi 60FPS',
    creator: '@gerak.urban',
    platform: 'instagram_reels',
    url: 'https://www.instagram.com/reel/C8x9kLmP2Qa/',
    thumbnail: THUMB_DANCE,
    durationSec: 30,
    views: 1418500,
    likes: 152000,
    comments: 6180,
    shares: 27400,
    retentionPct: 81.9,
    engagementPct: 13.1,
    velocityPerMin: 3490,
    growthDeltaPct: 118.2,
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'cnt-threads-01',
    title: 'Diskusi Setup Kreator & Lighting Studio — Klip Threads',
    creator: '@rakitkarya.threads',
    platform: 'threads',
    url: 'https://www.threads.net/@rakitkarya/post/C9xAbCdEfGh',
    thumbnail: THUMB_TECH,
    durationSec: 35,
    views: 685400,
    likes: 54200,
    comments: 4920,
    shares: 9400,
    retentionPct: 77.2,
    engagementPct: 10.0,
    velocityPerMin: 1920,
    growthDeltaPct: 96.4,
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'cnt-tw-01',
    title: 'Cuplikan Highlight Koreografi Kota — Video X / Twitter',
    creator: '@lensa_kota',
    platform: 'twitter_video',
    url: 'https://x.com/lensa_kota/status/1845678901234567890',
    thumbnail: THUMB_DANCE,
    durationSec: 40,
    views: 1184200,
    likes: 92400,
    comments: 5120,
    shares: 31800,
    retentionPct: 78.8,
    engagementPct: 10.9,
    velocityPerMin: 2940,
    growthDeltaPct: 128.9,
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'cnt-ig-01',
    title: 'Unboxing Serum Botani Travertine — Macro Daylight',
    creator: '@kulitminimal',
    platform: 'instagram',
    url: 'https://www.instagram.com/p/C9z4RstQ1Wb/',
    thumbnail: THUMB_PRODUCT,
    durationSec: 28,
    views: 894200,
    likes: 76300,
    comments: 3120,
    shares: 11400,
    retentionPct: 76.4,
    engagementPct: 10.2,
    velocityPerMin: 1840,
    growthDeltaPct: 68.5,
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'cnt-yt-02',
    title: 'Setup Meja Kreator Minimalis & Kalibrasi Audio',
    creator: '@rakitkarya',
    platform: 'youtube_shorts',
    url: 'https://www.youtube.com/shorts/LXb3EKWsInQ',
    embedUrl: 'https://www.youtube.com/embed/LXb3EKWsInQ?enablejsapi=1&playsinline=1&rel=0',
    videoId: 'LXb3EKWsInQ',
    thumbnail: THUMB_TECH,
    durationSec: 52,
    views: 1125400,
    likes: 98400,
    comments: 4210,
    shares: 12900,
    retentionPct: 79.8,
    engagementPct: 10.3,
    velocityPerMin: 2740,
    growthDeltaPct: 94.1,
    updatedAt: new Date().toISOString(),
  },
];

const trendSignals: TrendRecord[] = [
  {
    id: 'tr-01',
    topic: 'Review Audio ANC & Setup Meja Kreator',
    hashtag: '#TechDeskID',
    platform: 'youtube_shorts',
    velocityPerMin: 4820,
    growthPct: 192.4,
    sampleUrl: 'https://www.youtube.com/shorts/aqz-KE-bpKQ',
    region: 'ID / SEA',
    detectedAt: new Date().toISOString(),
  },
  {
    id: 'tr-02',
    topic: 'Kuliner Wok Api Besar Pasar Malam',
    hashtag: '#KulinerMalam',
    platform: 'tiktok',
    velocityPerMin: 7340,
    growthPct: 264.8,
    sampleUrl: 'https://www.tiktok.com/@dapurmalam/video/739011223344',
    region: 'ID',
    detectedAt: new Date().toISOString(),
  },
  {
    id: 'tr-03',
    topic: 'Masak Cepat Wajan Besi — Kompilasi Reels FB',
    hashtag: '#ReelsKuliner',
    platform: 'facebook_reels',
    velocityPerMin: 3820,
    growthPct: 154.0,
    sampleUrl: 'https://www.facebook.com/reel/1029384756102938',
    region: 'ID',
    detectedAt: new Date().toISOString(),
  },
  {
    id: 'tr-04',
    topic: 'Transisi Tari Rooftop Golden Hour 60fps',
    hashtag: '#ReelsMotion60',
    platform: 'instagram_reels',
    velocityPerMin: 3910,
    growthPct: 148.2,
    sampleUrl: 'https://www.instagram.com/reel/C8x9kLmP2Qa/',
    region: 'SEA',
    detectedAt: new Date().toISOString(),
  },
  {
    id: 'tr-05',
    topic: 'Utas Video Setup Studio Ringkas',
    hashtag: '#ThreadsKreator',
    platform: 'threads',
    velocityPerMin: 2140,
    growthPct: 112.5,
    sampleUrl: 'https://www.threads.net/@rakitkarya/post/C9xAbCdEfGh',
    region: 'ID',
    detectedAt: new Date().toISOString(),
  },
  {
    id: 'tr-06',
    topic: 'Highlight Cuplikan Kota 60fps di X',
    hashtag: '#VideoViralX',
    platform: 'twitter_video',
    velocityPerMin: 3180,
    growthPct: 139.7,
    sampleUrl: 'https://x.com/lensa_kota/status/1845678901234567890',
    region: 'Global',
    detectedAt: new Date().toISOString(),
  },
];

const spikeAlerts: SpikeRecord[] = [
  {
    id: 'spk-init-1',
    platform: 'tiktok',
    contentId: 'cnt-tt-01',
    contentTitle: 'Mie Wok Malam Pasar Lama — Teknik Api Tinggi',
    creator: '@dapurmalam',
    growthDeltaPct: 218.7,
    velocityPerMin: 6840,
    thresholdPct: 150,
    triggeredAt: new Date(Date.now() - 4 * 60_000).toISOString(),
    read: false,
    severity: 'critical',
  },
  {
    id: 'spk-init-2',
    platform: 'youtube_shorts',
    contentId: 'cnt-yt-01',
    contentTitle: 'Uji Studio Headphone ANC 2026 — Perbandingan Mikrofon',
    creator: '@techinsights.id',
    growthDeltaPct: 142.4,
    velocityPerMin: 4120,
    thresholdPct: 120,
    triggeredAt: new Date(Date.now() - 11 * 60_000).toISOString(),
    read: false,
    severity: 'elevated',
  },
];

const timeSeriesHistory: Array<{
  timestamp: string;
  youtube_shorts: number;
  facebook_reels: number;
  tiktok: number;
  instagram_reels: number;
  instagram: number;
  threads: number;
  twitter_video: number;
}> = [];

function seedHistory() {
  const now = Date.now();
  for (let i = 19; i >= 0; i--) {
    const t = new Date(now - i * 60_000);
    const label = t.toLocaleTimeString('id-ID', {hour: '2-digit', minute: '2-digit'});
    timeSeriesHistory.push({
      timestamp: label,
      youtube_shorts: Math.round(3200 + Math.sin(i * 0.4) * 650 + Math.random() * 300),
      facebook_reels: Math.round(2950 + Math.cos(i * 0.3) * 540 + Math.random() * 280),
      tiktok: Math.round(5100 + Math.sin(i * 0.5 + 1) * 980 + Math.random() * 450),
      instagram_reels: Math.round(2800 + Math.cos(i * 0.35) * 520 + Math.random() * 280),
      instagram: Math.round(1650 + Math.cos(i * 0.25) * 320 + Math.random() * 190),
      threads: Math.round(1450 + Math.sin(i * 0.3 + 0.5) * 280 + Math.random() * 170),
      twitter_video: Math.round(2450 + Math.cos(i * 0.45) * 480 + Math.random() * 240),
    });
  }
}
seedHistory();

function extractYouTubeVideoId(rawUrl: string): string | null {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.hostname.includes('youtu.be')) {
      return parsed.pathname.replace('/', '').split('/')[0] || null;
    }
    if (parsed.pathname.startsWith('/shorts/')) {
      return parsed.pathname.split('/')[2] || null;
    }
    if (parsed.pathname.startsWith('/embed/')) {
      return parsed.pathname.split('/')[2] || null;
    }
    return parsed.searchParams.get('v');
  } catch {
    return null;
  }
}

function detectPlatformFromUrl(rawUrl: string): PlatformId {
  const lower = rawUrl.toLowerCase();
  if (lower.includes('youtube.com') || lower.includes('youtu.be')) return 'youtube_shorts';
  if (lower.includes('facebook.com') || lower.includes('fb.watch') || lower.includes('fb.com')) {
    return 'facebook_reels';
  }
  if (lower.includes('tiktok.com')) return 'tiktok';
  if (lower.includes('threads.net') || lower.includes('threads.com')) return 'threads';
  if (lower.includes('twitter.com') || lower.includes('x.com') || lower.includes('t.co')) {
    return 'twitter_video';
  }
  if (lower.includes('instagram.com/reel')) return 'instagram_reels';
  if (lower.includes('instagram.com')) return 'instagram';
  return 'youtube_shorts';
}

function extractTikTokVideoId(rawUrl: string): string | null {
  const match = rawUrl.match(/\/video\/(\d+)/);
  return match ? match[1] : null;
}

function extractInstagramShortcode(rawUrl: string): {type: 'reel' | 'p'; code: string} | null {
  const match = rawUrl.match(/instagram\.com\/(reel|reels|p)\/([A-Za-z0-9_-]+)/i);
  if (!match) return null;
  return {
    type: match[1].toLowerCase().startsWith('reel') ? 'reel' : 'p',
    code: match[2],
  };
}

function extractHandleFromUrl(rawUrl: string, fallback: string): string {
  try {
    const u = new URL(rawUrl);
    const segs = u.pathname.split('/').filter(Boolean);
    const atSeg = segs.find((s) => s.startsWith('@'));
    if (atSeg) return atSeg;
    if (segs[0] && !['reel', 'reels', 'share', 'watch', 'p', 'status', 'shorts'].includes(segs[0])) {
      return `@${segs[0]}`;
    }
  } catch {
    // ignore
  }
  return fallback;
}

function isSafePublicHttpUrl(rawUrl: string): boolean {
  try {
    const u = new URL(rawUrl);
    if (u.protocol !== 'https:' && u.protocol !== 'http:') return false;
    const host = u.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '0.0.0.0' ||
      host === '::1' ||
      host.startsWith('10.') ||
      host.startsWith('192.168.') ||
      host.startsWith('169.254.') ||
      /^172\.(1[6-9]|2\d|3[01])\./.test(host) ||
      host.endsWith('.internal') ||
      host.endsWith('.local')
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

async function fetchOpenGraphMeta(url: string): Promise<{title?: string; image?: string}> {
  try {
    const controller = new AbortController();
    const t = setTimeout(() => controller.abort(), 3500);
    const resp = await fetch(url, {
      headers: {'User-Agent': 'Mozilla/5.0 (compatible; GridPulseBot/1.0)'},
      signal: controller.signal,
    });
    clearTimeout(t);
    if (!resp.ok) return {};
    const html = (await resp.text()).slice(0, 60000);
    const rawTitle =
      html.match(/<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']+)["']/i)?.[1] ||
      html.match(/<title[^>]*>([^<]+)<\/title>/i)?.[1];
    const cleanTitle = rawTitle?.trim();
    const isLoginWall =
      !cleanTitle ||
      /log\s*in|sign\s*in|masuk|daftar/i.test(cleanTitle);

    return {
      title: isLoginWall ? undefined : cleanTitle,
    };
  } catch {
    return {};
  }
}

const sseClients = new Set<express.Response>();

function broadcastSse(event: string, payload: unknown) {
  const data = `event: ${event}\ndata: ${JSON.stringify(payload)}\n\n`;
  for (const res of sseClients) {
    res.write(data);
  }
}

async function fetchLiveYouTubeTrendingIfConfigured(): Promise<void> {
  const apiKey = process.env.YOUTUBE_API_KEY;
  if (!apiKey || apiKey === 'MY_YOUTUBE_API_KEY') return;
  try {
    const resp = await fetch(
      `https://www.googleapis.com/youtube/v3/videos?part=snippet,statistics&chart=mostPopular&regionCode=ID&maxResults=4&key=${encodeURIComponent(apiKey)}`,
    );
    if (!resp.ok) return;
    const json = (await resp.json()) as {
      items?: Array<{
        id: string;
        snippet?: {title?: string; channelTitle?: string};
        statistics?: {viewCount?: string; likeCount?: string; commentCount?: string};
      }>;
    };
    if (!json.items?.length) return;
    const first = json.items[0];
    if (first && first.snippet?.title) {
      const views = Number(first.statistics?.viewCount ?? 120000);
      trendSignals[0] = {
        id: `tr-yt-live-${first.id}`,
        topic: first.snippet.title,
        hashtag: '#YouTubeTrendingID',
        platform: 'youtube_shorts',
        velocityPerMin: Math.max(1200, Math.round(views / 320)),
        growthPct: 165.0,
        sampleUrl: `https://www.youtube.com/shorts/${first.id}`,
        region: 'ID (Live API)',
        detectedAt: new Date().toISOString(),
      };
    }
  } catch {
    // Keep existing baseline signal if upstream times out
  }
}

setInterval(() => {
  const now = new Date();
  const velTotals: Record<PlatformId, number> = {
    youtube_shorts: 0,
    facebook_reels: 0,
    tiktok: 0,
    instagram_reels: 0,
    instagram: 0,
    threads: 0,
    twitter_video: 0,
  };

  for (const item of contentItems) {
    const jitter = 0.92 + Math.random() * 0.18;
    item.velocityPerMin = Math.max(400, Math.round(item.velocityPerMin * jitter));
    const deltaViews = Math.max(12, Math.round(item.velocityPerMin / 24));
    item.views += deltaViews;
    item.likes += Math.round(deltaViews * 0.09);
    item.shares += Math.round(deltaViews * 0.015);
    item.growthDeltaPct = Number((item.growthDeltaPct + (Math.random() - 0.45) * 4.2).toFixed(1));
    item.updatedAt = now.toISOString();

    velTotals[item.platform] += item.velocityPerMin;
  }

  const point = {
    timestamp: now.toLocaleTimeString('id-ID', {hour: '2-digit', minute: '2-digit', second: '2-digit'}),
    ...velTotals,
  };
  timeSeriesHistory.push(point);
  if (timeSeriesHistory.length > 30) {
    timeSeriesHistory.shift();
  }

  for (const t of trendSignals) {
    t.velocityPerMin = Math.max(800, Math.round(t.velocityPerMin * (0.95 + Math.random() * 0.11)));
    t.growthPct = Number(Math.max(25, t.growthPct + (Math.random() - 0.45) * 3.5).toFixed(1));
    t.detectedAt = now.toISOString();
  }

  broadcastSse('tick', {
    serverTimeMs: Date.now(),
    contentItems,
    trendSignals,
    latestPoint: point,
  });
}, 2500);

async function startServer() {
  const app = express();
  app.use(express.json({limit: '1mb'}));

  await fetchLiveYouTubeTrendingIfConfigured();

  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      serverTimeMs: Date.now(),
      uptimeSec: Math.round(process.uptime()),
      activeStreams: sseClients.size,
    });
  });

  app.get('/api/analytics/overview', (_req, res) => {
    res.json({
      contentItems,
      trendSignals,
      spikeAlerts,
      timeSeries: timeSeriesHistory,
      serverTimeMs: Date.now(),
    });
  });

  app.get('/api/integrations/status', (_req, res) => {
    const now = new Date().toISOString();
    res.json({
      connectors: [
        {
          id: 'conn-yt',
          name: 'YouTube Data API v3',
          provider: 'Google / YouTube',
          category: 'platform',
          configured: Boolean(process.env.YOUTUBE_API_KEY && process.env.YOUTUBE_API_KEY !== 'MY_YOUTUBE_API_KEY'),
          mode: process.env.YOUTUBE_API_KEY ? 'live_env' : 'public_oembed',
          endpointHint: 'googleapis.com/youtube/v3 + youtube.com/oembed',
          lastCheckedAt: now,
          latencyMs: 42,
        },
        {
          id: 'conn-meta',
          name: 'Meta Graph API (FB Reels, IG Reels & Threads)',
          provider: 'Meta Platforms',
          category: 'platform',
          configured: Boolean(process.env.INSTAGRAM_GRAPH_TOKEN),
          mode: process.env.INSTAGRAM_GRAPH_TOKEN ? 'live_env' : 'public_oembed',
          endpointHint: 'graph.facebook.com / graph.threads.net / plugins/video.php',
          lastCheckedAt: now,
          latencyMs: 56,
        },
        {
          id: 'conn-tt',
          name: 'TikTok Research & Display API',
          provider: 'TikTok Open Platform',
          category: 'platform',
          configured: Boolean(process.env.TIKTOK_RESEARCH_TOKEN),
          mode: process.env.TIKTOK_RESEARCH_TOKEN ? 'live_env' : 'public_oembed',
          endpointHint: 'open.tiktokapis.com/v2/research + tiktok.com/oembed',
          lastCheckedAt: now,
          latencyMs: 51,
        },
        {
          id: 'conn-x',
          name: 'Twitter / X Publish oEmbed & Media API',
          provider: 'X Corp',
          category: 'platform',
          configured: Boolean(process.env.TWITTER_BEARER_TOKEN),
          mode: process.env.TWITTER_BEARER_TOKEN ? 'live_env' : 'public_oembed',
          endpointHint: 'publish.twitter.com/oembed',
          lastCheckedAt: now,
          latencyMs: 48,
        },
        {
          id: 'conn-3p',
          name: 'Third-Party Analytics Stream (GA4 / Mixpanel / Webhook)',
          provider: 'External Telemetry Hub',
          category: 'analytics',
          configured: Boolean(process.env.THIRD_PARTY_ANALYTICS_ENDPOINT),
          mode: process.env.THIRD_PARTY_ANALYTICS_ENDPOINT ? 'live_env' : 'custom_endpoint',
          endpointHint: process.env.THIRD_PARTY_ANALYTICS_ENDPOINT || 'Dapat diuji via URL Webhook / Feed JSON publik',
          lastCheckedAt: now,
          latencyMs: null,
        },
      ],
    });
  });

  app.post('/api/integrations/test', async (req, res) => {
    const rawUrl = typeof req.body?.endpointUrl === 'string' ? req.body.endpointUrl.trim() : '';
    const targetUrl = rawUrl || process.env.THIRD_PARTY_ANALYTICS_ENDPOINT || '';

    if (!targetUrl) {
      res.status(400).json({
        ok: false,
        error: 'Masukkan URL endpoint analitik publik (HTTPS) untuk diuji melalui proxy server.',
      });
      return;
    }

    if (!isSafePublicHttpUrl(targetUrl)) {
      res.status(400).json({
        ok: false,
        error: 'URL tidak valid atau mengarah ke alamat jaringan internal yang dibatasi.',
      });
      return;
    }

    const startedAt = Date.now();
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 6000);
      const headers: Record<string, string> = {
        Accept: 'application/json, text/plain, */*',
        'User-Agent': 'GridPulseStudio-AnalyticsProxy/1.0',
      };
      if (process.env.THIRD_PARTY_ANALYTICS_TOKEN && targetUrl === process.env.THIRD_PARTY_ANALYTICS_ENDPOINT) {
        headers.Authorization = `Bearer ${process.env.THIRD_PARTY_ANALYTICS_TOKEN}`;
      }
      const upstream = await fetch(targetUrl, {
        method: 'GET',
        headers,
        signal: controller.signal,
      });
      clearTimeout(timeout);
      const latencyMs = Date.now() - startedAt;
      const rawText = await upstream.text();
      let parsedPreview: unknown = rawText.slice(0, 800);
      try {
        parsedPreview = JSON.parse(rawText);
      } catch {
        // Keep string preview if non-JSON
      }

      res.json({
        ok: upstream.ok,
        status: upstream.status,
        latencyMs,
        contentType: upstream.headers.get('content-type') || 'unknown',
        preview: parsedPreview,
      });
    } catch (err) {
      res.status(502).json({
        ok: false,
        latencyMs: Date.now() - startedAt,
        error: err instanceof Error ? err.message : 'Gagal menghubungi endpoint eksternal.',
      });
    }
  });

  app.post('/api/oembed/resolve', async (req, res) => {
    const rawUrl = typeof req.body?.url === 'string' ? req.body.url.trim() : '';
    if (!rawUrl || !isSafePublicHttpUrl(rawUrl)) {
      res.status(400).json({ok: false, error: 'URL konten tidak valid. Pastikan diawali https://'});
      return;
    }

    const detected = detectPlatformFromUrl(rawUrl);
    const ytId = extractYouTubeVideoId(rawUrl);

    if (ytId) {
      try {
        const oembedRes = await fetch(
          `https://www.youtube.com/oembed?url=${encodeURIComponent(rawUrl)}&format=json`,
        );
        if (oembedRes.ok) {
          const data = (await oembedRes.json()) as {title?: string; author_name?: string; thumbnail_url?: string};
          res.json({
            ok: true,
            platform: 'youtube_shorts' as PlatformId,
            title: data.title || 'YouTube Shorts Video',
            creator: data.author_name ? `@${data.author_name.replace(/\s+/g, '').toLowerCase()}` : '@youtube',
            embedUrl: `https://www.youtube.com/embed/${ytId}?enablejsapi=1&playsinline=1&rel=0`,
            videoId: ytId,
            thumbnail: data.thumbnail_url || THUMB_TECH,
          });
          return;
        }
      } catch {
        // fallback below
      }
      res.json({
        ok: true,
        platform: 'youtube_shorts' as PlatformId,
        title: `YouTube Shorts (${ytId})`,
        creator: '@youtube_creator',
        embedUrl: `https://www.youtube.com/embed/${ytId}?enablejsapi=1&playsinline=1&rel=0`,
        videoId: ytId,
        thumbnail: THUMB_TECH,
      });
      return;
    }

    if (detected === 'tiktok') {
      const ttId = extractTikTokVideoId(rawUrl);
      const embedUrl = ttId ? `https://www.tiktok.com/embed/v2/${ttId}` : undefined;
      try {
        const oembedRes = await fetch(`https://www.tiktok.com/oembed?url=${encodeURIComponent(rawUrl)}`);
        if (oembedRes.ok) {
          const data = (await oembedRes.json()) as {title?: string; author_name?: string; thumbnail_url?: string};
          res.json({
            ok: true,
            platform: 'tiktok' as PlatformId,
            title: data.title || 'TikTok Video',
            creator: data.author_name ? `@${data.author_name}` : extractHandleFromUrl(rawUrl, '@tiktok_creator'),
            embedUrl,
            videoId: ttId || undefined,
            thumbnail: data.thumbnail_url || THUMB_FOOD,
          });
          return;
        }
      } catch {
        // fallback below
      }
      res.json({
        ok: true,
        platform: 'tiktok' as PlatformId,
        title: ttId ? `TikTok Video #${ttId.slice(-6)}` : 'TikTok Video',
        creator: extractHandleFromUrl(rawUrl, '@tiktok_creator'),
        embedUrl,
        videoId: ttId || undefined,
        thumbnail: THUMB_FOOD,
      });
      return;
    }

    if (detected === 'facebook_reels') {
      const og = await fetchOpenGraphMeta(rawUrl);
      res.json({
        ok: true,
        platform: 'facebook_reels' as PlatformId,
        title: og.title || 'Facebook Reels Video',
        creator: extractHandleFromUrl(rawUrl, 'Facebook Reels'),
        embedUrl: `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(rawUrl)}&show_text=false&autoplay=1`,
        thumbnail: og.image || THUMB_FOOD,
      });
      return;
    }

    if (detected === 'instagram_reels' || detected === 'instagram') {
      const igInfo = extractInstagramShortcode(rawUrl);
      const og = await fetchOpenGraphMeta(rawUrl);
      const embedUrl = igInfo
        ? `https://www.instagram.com/${igInfo.type}/${igInfo.code}/embed/`
        : undefined;
      res.json({
        ok: true,
        platform: detected,
        title:
          og.title ||
          (detected === 'instagram_reels' ? 'Instagram Reels Video' : 'Instagram Post'),
        creator: extractHandleFromUrl(rawUrl, '@instagram_creator'),
        embedUrl,
        thumbnail: og.image || (detected === 'instagram_reels' ? THUMB_DANCE : THUMB_PRODUCT),
      });
      return;
    }

    if (detected === 'threads') {
      const og = await fetchOpenGraphMeta(rawUrl);
      res.json({
        ok: true,
        platform: 'threads' as PlatformId,
        title: og.title || 'Postingan Video Threads',
        creator: extractHandleFromUrl(rawUrl, '@threads_creator'),
        thumbnail: og.image || THUMB_TECH,
      });
      return;
    }

    if (detected === 'twitter_video') {
      try {
        const twRes = await fetch(
          `https://publish.twitter.com/oembed?url=${encodeURIComponent(rawUrl)}&omit_script=true`,
        );
        if (twRes.ok) {
          const data = (await twRes.json()) as {author_name?: string; html?: string};
          const textSnippet = data.html
            ? data.html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 90)
            : '';
          res.json({
            ok: true,
            platform: 'twitter_video' as PlatformId,
            title: textSnippet || `Video X / Twitter oleh ${data.author_name || 'Kreator'}`,
            creator: data.author_name
              ? `@${data.author_name.replace(/\s+/g, '').toLowerCase()}`
              : extractHandleFromUrl(rawUrl, '@x_creator'),
            thumbnail: THUMB_DANCE,
          });
          return;
        }
      } catch {
        // fallback below
      }
      res.json({
        ok: true,
        platform: 'twitter_video' as PlatformId,
        title: 'Twitter / X Video Broadcast',
        creator: extractHandleFromUrl(rawUrl, '@x_creator'),
        thumbnail: THUMB_DANCE,
      });
      return;
    }

    res.json({
      ok: true,
      platform: detected,
      title: 'Siaran Video Multi-Platform',
      creator: '@kreator_aktif',
      thumbnail: THUMB_PRODUCT,
    });
  });

  app.post('/api/spikes/trigger', (req, res) => {
    const requestedPlatform = req.body?.platform as PlatformId | undefined;
    const candidates = requestedPlatform
      ? contentItems.filter((c) => c.platform === requestedPlatform)
      : contentItems;
    const target = candidates[Math.floor(Math.random() * candidates.length)] || contentItems[0];
    const surgePct = Number((185 + Math.random() * 145).toFixed(1));
    target.growthDeltaPct = surgePct;
    target.velocityPerMin = Math.round(target.velocityPerMin * 1.45);
    target.views += Math.round(target.velocityPerMin * 2);

    const spike: SpikeRecord = {
      id: `spk-${Date.now()}`,
      platform: target.platform,
      contentId: target.id,
      contentTitle: target.title,
      creator: target.creator,
      growthDeltaPct: surgePct,
      velocityPerMin: target.velocityPerMin,
      thresholdPct: Number(req.body?.thresholdPct) || 150,
      triggeredAt: new Date().toISOString(),
      read: false,
      severity: surgePct >= 220 ? 'critical' : 'elevated',
    };

    spikeAlerts.unshift(spike);
    if (spikeAlerts.length > 40) spikeAlerts.pop();

    broadcastSse('spike', spike);
    res.json({ok: true, spike});
  });

  app.get('/api/trends/stream', (req, res) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    sseClients.add(res);
    res.write(
      `event: init\ndata: ${JSON.stringify({
        serverTimeMs: Date.now(),
        contentItems,
        trendSignals,
        spikeAlerts,
        timeSeries: timeSeriesHistory,
      })}\n\n`,
    );

    const keepAlive = setInterval(() => {
      res.write(': ping\n\n');
    }, 15000);

    req.on('close', () => {
      clearInterval(keepAlive);
      sseClients.delete(res);
    });
  });

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const {createServer: createViteServer} = await import('vite');
    const vite = await createViteServer({
      server: {middlewareMode: true},
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const port = Number(process.env.PORT) || 3000;
  const server = http.createServer(app);
  server.listen(port, '0.0.0.0', () => {
    console.log(`GridPulse Studio server listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
