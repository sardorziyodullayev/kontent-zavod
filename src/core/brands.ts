// Kontent kanallari (brendlar). Bitta zavod — bir nechta kanal: har videoning o'z kanali bor.
// auto: true — worker shu kanalning postlarini o'zi joylaydi. Hozir server kalitlari faqat PixelMind akkauntlariniki,
// shuning uchun boshqa kanallarning videosi hech qachon avtomatik chiqmaydi (nextQueue, publishNow va worker tekshiradi).
import type { BrandId, Platform, PlatformId, State, Video } from './types';

export interface Brand {
  id: BrandId;
  name: string;
  /** null — kanal manzili hali berilmagan */
  handle: string | null;
  tagline: string;
  focus: string;
  format: string;
  platforms: PlatformId[];
  topics: string[];
  hashtags: string;
  auto: boolean;
}

export const BRANDS: Brand[] = [
  {
    id: 'pixelmind', name: 'PixelMind', handle: '@pixelminduz', tagline: 'AI kontent zavodi', focus: 'Biznes uchun sun’iy intellekt', format: 'Qisqa video va post',
    platforms: ['youtube', 'instagram', 'tiktok', 'telegram', 'facebook'],
    topics: ['AI vositalari', 'Biznes uchun AI', 'AI yangiliklar', 'Darslik', 'AI bilan daromad', 'Avtomatlashtirish'], hashtags: '#ai #pixelmind', auto: true,
  },
  {
    id: 'ongora', name: 'ONGORA', handle: '@ongora.media', tagline: 'O‘zingizni anglashdan boshlang.', focus: 'Psixologiya va inson xulqi', format: 'Hujjatli tushuntirish, 2D, 40–60 soniya',
    platforms: ['instagram', 'youtube', 'tiktok'],
    topics: ['Ijtimoiy psixologiya', 'Diqqat va xotira', 'Odatlar va iroda', 'Hissiyotlar', 'Qaror qabul qilish'], hashtags: '#ongora #psixologiya #ongosti #insonxulqi', auto: false,
  },
  {
    id: 'negalab', name: 'NEGA LAB', handle: null, tagline: 'Inson ongidagi ko‘rinmas mexanizmlar.', focus: 'Kundalik «nega?» savollari', format: '3D tushuntirish, 60 soniyagacha',
    platforms: ['instagram'],
    topics: ['Inson tanasi', 'Fizika', 'Buyumlar qanday ishlaydi', 'Tabiat'], hashtags: '#negalab', auto: false,
  },
];
export const BRAND_IDS = BRANDS.map((b) => b.id);
export const DEFAULT_BRAND: BrandId = 'pixelmind';
export const isBrand = (x: unknown): x is BrandId => BRAND_IDS.includes(x as BrandId);
export const brandOf = (id: BrandId | undefined): Brand => BRANDS.find((b) => b.id === id) ?? BRANDS[0];
export const bname = (id: BrandId | undefined) => brandOf(id).name;
export const ALL_TOPICS = BRANDS.flatMap((b) => b.topics);
/** Shu video worker tomonidan avtomatik joylanadimi. */
export const isAuto = (v: Pick<Video, 'brand'>) => brandOf(v.brand).auto;
/** PixelMind'dan boshqa kanal nomi matnda ko'rinib tursin: "[ONGORA] " */
export const brandPrefix = (v: Pick<Video, 'brand'>) => (v.brand === DEFAULT_BRAND ? '' : `[${bname(v.brand)}] `);

export type Scope = 'all' | BrandId;

/** Holatning bitta kanalga tegishli qismi: videolari, akkauntlari va jurnali. 'all' — o'zgarishsiz.
 *  Faqat ko'rsatish uchun: natijani saqlash mumkin emas. */
export function scopeState(state: State, scope: Scope): State {
  if (scope === 'all') return state;
  const b = brandOf(scope);
  const videos = state.videos.filter((v) => v.brand === b.id);
  const platforms: Platform[] = b.auto
    ? state.platforms
    : b.platforms.map((id) => ({ id, brand: b.id, handle: b.handle ?? '', base: 0, connected: false, tokenExpiresAt: null, organicPerDay: 0, since: state.seededAt }));
  const titles = videos.map((v) => `“${v.title}”`);
  const others = state.videos.filter((v) => v.brand !== b.id).map((v) => `“${v.title}”`);
  const activity = state.activity.filter((a) => (b.auto ? !others.some((t) => a.text.includes(t)) : titles.some((t) => a.text.includes(t))));
  return { ...state, videos, platforms, activity };
}
