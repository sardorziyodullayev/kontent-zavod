export type PlatformId = 'youtube' | 'instagram' | 'tiktok' | 'telegram' | 'facebook';
/** Kontent kanali: zavod bir nechta kanal uchun ishlaydi (src/core/brands.ts). */
export type BrandId = 'pixelmind' | 'ongora' | 'negalab';
export type Stage = 'idea' | 'script' | 'production' | 'editing' | 'ready' | 'scheduled' | 'published';
export type PostStatus = 'scheduled' | 'published' | 'failed' | 'missed';
export type Format = 'short' | 'long';
export type ChecklistKey = 'script' | 'voice' | 'footage' | 'edit' | 'thumbnail' | 'subtitles' | 'caption' | 'approved';

export interface Stats {
  views: number;
  likes: number;
  comments: number;
  shares: number;
  saves: number;
  subs: number;
  retention: number;
  ctr: number | null;
}

export interface Snapshot extends Partial<Stats> {
  t: number;
}

/** Simulyatsiya modeli: ko'rishlar V*(1-e^(-t/tau)) bo'yicha o'sadi. */
export interface GrowthModel {
  V: number;
  tau: number;
  like: number;
  comment: number;
  share: number;
  save: number;
  subs: number;
  ret: number;
  ctr: number | null;
}

export interface Post {
  id: string;
  platform: PlatformId;
  scheduledAt: number;
  publishedAt: number | null;
  status: PostStatus;
  url?: string;
  error?: string | null;
  model: GrowthModel | null;
  snapshots: Snapshot[];
}

export interface Script {
  template: string;
  hook: string;
  body: string;
  cta: string;
  hashtags: string;
  description: string;
}

export interface Video {
  id: string;
  brand: BrandId;
  title: string;
  topic: string;
  format: Format;
  duration: number;
  status: Stage;
  createdAt: number;
  owner: string;
  checklist: Record<ChecklistKey, boolean>;
  script: Script;
  notes: string;
  posts: Post[];
  viral?: boolean;
}

export interface Platform {
  id: PlatformId;
  handle: string;
  base: number;
  connected: boolean;
  tokenExpiresAt: number | null;
  organicPerDay: number;
  since: number;
  manualDelta?: number;
  /** faqat scopeState() yasagan (bazada yo'q) akkauntlarda; bo'sh — PixelMind */
  brand?: BrandId;
}

/** Zavod joylamaydigan, faqat kuzatiladigan YouTube kanal (masalan Tiny Ledger). Worker har 30 daqiqada yangilaydi. */
export interface ChannelVideo {
  id: string;
  title: string;
  publishedAt: number;
  privacy: 'public' | 'unlisted' | 'private';
  publishAt?: number | null;
  duration: number;
  views: number;
  likes: number;
  comments: number;
}

export interface ExtChannel {
  id: string;
  key: string;
  title: string;
  handle: string;
  thumb?: string;
  subscribers: number;
  views: number;
  videoCount: number;
  syncedAt: number;
  history: { t: number; subs: number; views: number }[];
  videos: ChannelVideo[];
}

export interface Activity {
  t: number;
  type: string;
  text: string;
}

export interface Goals {
  monthlySubs: number;
  monthlyViews: number;
  weeklyVideos: number;
}

export interface Workspace {
  name: string;
  timezone: string;
  autoPublish: boolean;
}

export interface State {
  version: 1;
  seededAt: number;
  updatedAt?: number;
  nextId: { v: number; p: number };
  workspace: Workspace;
  goals: Goals;
  platforms: Platform[];
  videos: Video[];
  activity: Activity[];
  channels?: ExtChannel[];
}

export interface Forecast {
  mid: number;
  lo: number;
  hi: number;
  subs: number;
  subsLo: number;
  subsHi: number;
  er: number;
  n: number;
  confidence: 'yuqori' | 'o‘rta' | 'past';
  factors: { soat: number; kun: number; mavzu: number };
}

export type AlertLevel = 'critical' | 'serious' | 'warning' | 'good';
export interface Alert {
  level: AlertLevel;
  title: string;
  text: string;
  t: number;
  videoId?: string;
  /** qayta urinish mumkin bo'lgan postlar (video tayyor bo'lsa) */
  postIds?: string[];
  platformId?: PlatformId;
  action?: 'retry' | 'plan' | 'manual';
}

export interface Insight {
  kind: 'time' | 'topic' | 'subs' | 'format' | 'hook' | 'cadence';
  text: string;
  platform?: PlatformId;
}

export interface QueueItem {
  postId: string;
  videoId: string;
  brand: BrandId;
  /** false — worker joylamaydi, odam o'zi joylab havolasini kiritadi */
  auto: boolean;
  title: string;
  platform: PlatformId;
  scheduledAt: number;
  ready: boolean;
  readiness: number;
  caption: string;
  hashtags: string;
  format: Format;
  dueIn: number;
}
