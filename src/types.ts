export type PlatformId =
  | 'youtube_shorts'
  | 'facebook_reels'
  | 'tiktok'
  | 'instagram_reels'
  | 'instagram'
  | 'threads'
  | 'twitter_video';

export type NavSection = 'grid' | 'analytics' | 'trends_api' | 'alerts' | 'settings_pdf';

export interface ContentItem {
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

export interface PlatformSummary {
  platform: PlatformId;
  label: string;
  activeScreens: number;
  totalViews: number;
  avgRetentionPct: number;
  avgEngagementPct: number;
  velocityPerMin: number;
  growthPct: number;
}

export interface TimeSeriesPoint {
  timestamp: string;
  youtube_shorts: number;
  facebook_reels: number;
  tiktok: number;
  instagram_reels: number;
  instagram: number;
  threads: number;
  twitter_video: number;
}

export interface TrendSignal {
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

export interface SpikeAlert {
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

export interface ConnectorStatus {
  id: string;
  name: string;
  provider: string;
  category: 'platform' | 'analytics' | 'webhook';
  configured: boolean;
  mode: 'live_env' | 'public_oembed' | 'custom_endpoint';
  endpointHint: string;
  lastCheckedAt: string;
  latencyMs: number | null;
}

export interface AutoReloadConfig {
  enabled: boolean;
  intervalSeconds: number;
  mode: 'screens_only' | 'full_page';
  autoRecoverOnReconnect: boolean;
}

export interface SpikeRuleConfig {
  enabled: boolean;
  growthThresholdPct: number;
  minVelocityPerMin: number;
  soundEnabled: boolean;
}

export interface SyncClockState {
  isPlaying: boolean;
  playbackRate: number;
  basePositionSec: number;
  updatedAtMs: number;
  loop: boolean;
  muted: boolean;
  syncLock: boolean;
}
