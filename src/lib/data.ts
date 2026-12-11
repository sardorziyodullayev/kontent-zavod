// Ma'lumot qatlami: server bo'lsa API, bo'lmasa (GitHub Pages) brauzer xotirasidagi demo.
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from '@/components/toast';
import { useEffect, useState } from 'react';
import { applyAction, emptyState, seed, tick, type Action, type State } from '@/core';
import type { Me, NarxtopData } from '@/core/narxtop';
import { lang } from './lang';
import { ls } from './utils';

export type Mode = 'server' | 'demo';
export interface AppData { mode: Mode; state: State }

const LS_STATE = 'kz-state-v2';
const LS_TOKEN = 'kz-token';
const API = `${import.meta.env.BASE_URL}api`;

function loadDemo(): AppData {
  let s: State | null = null;
  try { s = JSON.parse(ls.get(LS_STATE) ?? 'null'); } catch { /* buzilgan */ }
  if (!s || s.version !== 1 || !Array.isArray(s.videos)) s = seed(Date.now());
  tick(s, Date.now());
  ls.set(LS_STATE, JSON.stringify(s));
  return { mode: 'demo', state: s };
}

/** Server ADMIN_TOKEN so'rayapti: panel kirish oynasini ko'rsatadi. */
export class AuthError extends Error {
  constructor(message = 'Kirish kerak') { super(message); }
}

const authHeader = (): Record<string, string> => {
  const tok = ls.get(LS_TOKEN);
  return tok ? { Authorization: `Bearer ${tok}` } : {};
};

export const saveToken = (t: string) => ls.set(LS_TOKEN, t.trim());
export const logout = () => ls.del(LS_TOKEN);

/** Server tirikmi (ServerDown ekrani shu bilan kutadi). */
export const serverAlive = () => fetch(`${API}/health`, { cache: 'no-store' }).then((r) => r.ok, () => false);

let detected: Mode | null = null;
async function fetchState(): Promise<AppData> {
  if (detected !== 'demo') {
    let failed = false;
    // 404 yoki JSON bo'lmagan javob — statik hosting (demo). Tarmoq xatosi/5xx — server hali ishga tushmoqda, qayta urinamiz.
    for (let attempt = 0; attempt < 5; attempt++) {
      let transient = false;
      try {
        const r = await fetch(`${API}/state`, { cache: 'no-store', headers: authHeader() });
        if (r.status === 401) { detected = 'server'; throw new AuthError(ls.get(LS_TOKEN) ? 'Token noto‘g‘ri' : undefined); }
        transient = r.status >= 500;
        const j = r.ok ? await r.json().catch(() => null) : null;
        if (j?.mode === 'server') { detected = 'server'; return { mode: 'server', state: j.state }; }
      } catch (e) {
        if (e instanceof AuthError) throw e;
        transient = true;
      }
      failed = transient;
      if (!transient) break;
      await new Promise((ok) => setTimeout(ok, 800));
    }
    // server bir marta javob bergan yoki vaqtincha ishlamayapti (5xx, tarmoq) — hech qachon soxta demo ma'lumot ko'rsatmaymiz
    if (detected === 'server' || failed) throw new Error('Server bilan aloqa yo‘q');
    detected = 'demo';
  }
  return loadDemo();
}

async function request<T>(path: string, body: unknown): Promise<T> {
  const r = await fetch(`${API}${path}`, { method: 'POST', headers: { 'Content-Type': 'application/json', ...authHeader() }, body: JSON.stringify(body) });
  if (r.status === 401) { logout(); location.reload(); throw new AuthError('Sessiya tugadi, qayta kiring'); }
  const j = await r.json();
  if (!r.ok) throw new Error(j.error ?? 'Xato');
  return j;
}

export const useAppData = () =>
  useQuery({ queryKey: ['state'], queryFn: fetchState, retry: (n, e) => !(e instanceof AuthError) && n < 1, refetchInterval: (q) => (q.state.data ? 60_000 : false), staleTime: 20_000, refetchOnWindowFocus: true });

/** Natijasi oldindan ma'lum amallar: ekranda darhol ko'rinadi, server javobini kutmaydi (xato bo'lsa qaytariladi). */
const INSTANT = new Set<Action['type']>(['video.update', 'video.move', 'video.check', 'video.delete', 'post.reschedule', 'post.remove', 'post.retry', 'post.published', 'platform.update', 'goals.update', 'workspace.update']);
const DONE: Partial<Record<Action['type'], string>> = {
  'video.create': 'Video qo‘shildi', 'video.delete': 'Video o‘chirildi', 'post.schedule': 'Rejaga qo‘shildi', 'post.reschedule': 'Vaqt o‘zgardi', 'post.remove': 'Rejadan olindi',
  'post.retry': '15 daqiqadan keyin qayta uriniladi', 'post.publishNow': 'Joylash navbatiga qo‘yildi', 'post.published': 'Joylangan deb belgilandi', 'goals.update': 'Maqsadlar saqlandi', 'workspace.update': 'Saqlandi',
};

/** Amal bajaradi va yangi holatni keshga yozadi. Natija (masalan yangi video) qaytariladi. */
export function useAct() {
  const qc = useQueryClient();
  return useMutation({
    mutationKey: ['act'],
    onMutate: async (action: Action) => {
      if (!INSTANT.has(action.type)) return undefined;
      await qc.cancelQueries({ queryKey: ['state'] });
      const prev = qc.getQueryData<AppData>(['state']);
      if (!prev) return undefined;
      const s = structuredClone(prev.state);
      try { applyAction(s, action, Date.now()); } catch { return undefined; }
      qc.setQueryData<AppData>(['state'], { ...prev, state: s });
      return { prev };
    },
    onError: (e, _a, ctx) => {
      if (ctx?.prev) { qc.setQueryData(['state'], ctx.prev); void qc.invalidateQueries({ queryKey: ['state'] }); }
      toast(e instanceof Error ? e.message : 'Xato', 'error');
    },
    mutationFn: async (action: Action): Promise<{ data: AppData; result: unknown }> => {
      const cur = qc.getQueryData<AppData>(['state']);
      if (cur?.mode === 'server') {
        const j = await request<{ state: State; result: unknown }>('/action', action);
        return { data: { mode: 'server', state: j.state }, result: j.result };
      }
      // ekrandagi holatga amal allaqachon qo'llangan bo'lishi mumkin (onMutate), shuning uchun saqlangan nusxadan boshlaymiz
      const s = loadDemo().state;
      tick(s, Date.now());
      const result = applyAction(s, action, Date.now());
      ls.set(LS_STATE, JSON.stringify(s));
      return { data: { mode: 'demo', state: s }, result };
    },
    onSuccess: ({ data }, action) => {
      // ketma-ket bosilgan amallarda faqat oxirgi javob ekranga yoziladi: oraliq javob yangi bosishni orqaga qaytarmasin
      if (qc.isMutating({ mutationKey: ['act'] }) <= 1) qc.setQueryData(['state'], data);
      const done = DONE[action.type];
      if (done) toast(done);
    },
  });
}

export function useReplaceState() {
  const qc = useQueryClient();
  return async (next: State | 'reset' | 'empty') => {
    const cur = qc.getQueryData<AppData>(['state']);
    if (cur?.mode === 'server') {
      if (next === 'reset' || next === 'empty') await request('/reset', { empty: next === 'empty' });
      else await request('/import', next);
      await qc.invalidateQueries({ queryKey: ['state'] });
    } else {
      const s = next === 'reset' ? seed(Date.now()) : next === 'empty' ? emptyState(Date.now(), cur?.state) : tick(next, Date.now());
      ls.set(LS_STATE, JSON.stringify(s));
      qc.setQueryData(['state'], { mode: 'demo', state: s });
    }
  };
}

/** Hozirgi vaqt, berilgan oraliqda yangilanadi. */
export function useNow(ms = 60_000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), ms);
    return () => clearInterval(id);
  }, [ms]);
  return now;
}

// ---------- video fayllar (faqat server rejimida) ----------
export interface MediaInfo { videoId: string; name: string; size: number; uploadedAt: number }

export function useMedia(enabled: boolean) {
  return useQuery({
    queryKey: ['media'], enabled, refetchInterval: 60_000,
    queryFn: async (): Promise<MediaInfo[]> => {
      const r = await fetch(`${API}/media`, { headers: authHeader(), cache: 'no-store' });
      if (!r.ok) throw new Error('Fayllar ro‘yxati olinmadi');
      return r.json();
    },
  });
}

/** Faylni serverga yuklaydi; onProgress 0..1. XHR — fetch yuklash foizini bermaydi. */
export function uploadMedia(videoId: string, file: File, onProgress: (p: number) => void) {
  return new Promise<MediaInfo>((ok, fail) => {
    const x = new XMLHttpRequest();
    x.open('PUT', `${API}/media/${videoId}`);
    for (const [k, v] of Object.entries(authHeader())) x.setRequestHeader(k, v);
    x.setRequestHeader('Content-Type', file.type || 'video/mp4');
    x.upload.onprogress = (e) => e.lengthComputable && onProgress(e.loaded / e.total);
    x.onload = () => {
      let j: { error?: string } & Partial<MediaInfo> = {};
      try { j = JSON.parse(x.responseText); } catch { /* bo'sh javob */ }
      if (x.status >= 200 && x.status < 300) ok(j as MediaInfo);
      else fail(new Error(j.error ?? `Yuklanmadi (${x.status})`));
    };
    x.onerror = () => fail(new Error('Tarmoq xatosi'));
    x.send(file);
  });
}

export async function deleteMedia(videoId: string) {
  const r = await fetch(`${API}/media/${videoId}`, { method: 'DELETE', headers: authHeader() });
  if (!r.ok) throw new Error('O‘chirilmadi');
}

// ---------- kirish (login/parol) va Narxtop bo'limi ----------

/** Server API: JSON so'rov, xato bo'lsa server matni bilan Error. 401 — qayta kirish. */
export async function apiCall<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
  const r = await fetch(`${API}${path}`, { method, cache: 'no-store', headers: { ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}), 'X-Lang': lang(), ...authHeader() }, body: body !== undefined ? JSON.stringify(body) : undefined });
  // sessiya tugagan yoki parol o'zgargan: kirish oynasiga qaytamiz (request() dagi kabi)
  if (r.status === 401 && !path.startsWith('/auth/')) { logout(); location.reload(); throw new AuthError('Sessiya tugadi, qayta kiring'); }
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error((j as { error?: string }).error ?? `Xato (${r.status})`);
  return j as T;
}

export type MeInfo = Me & { via: 'session' | 'token' | 'local' };
/** Kim kirgan. Demo (statik hosting) da null — panel odatdagidek ishlaydi. */
export const useMe = () =>
  useQuery({
    queryKey: ['me'], staleTime: 5 * 60_000, retry: (n, e) => !(e instanceof AuthError) && n < 2,
    queryFn: async (): Promise<MeInfo | null> => {
      let r: Response;
      try { r = await fetch(`${API}/me`, { cache: 'no-store', headers: authHeader() }); } catch { return null; }
      if (r.status >= 500) throw new Error('Server bilan aloqa yo‘q');
      if (r.status === 401) throw new AuthError(ls.get(LS_TOKEN) ? 'Login yoki parol eskirgan, qayta kiring' : undefined);
      const j = r.ok ? await r.json().catch(() => null) : null;
      return j && typeof j.role === 'string' ? j : null;
    },
  });

export async function loginWithPassword(login: string, password: string) {
  const j = await apiCall<{ token: string; me: Me }>('/auth/login', 'POST', { login, password });
  saveToken(j.token);
  return j.me;
}

export const useNarxtop = (enabled = true) =>
  useQuery({ queryKey: ['narxtop'], enabled, queryFn: () => apiCall<NarxtopData>('/narxtop'), refetchInterval: 30_000, refetchOnWindowFocus: true, retry: (n, e) => !(e instanceof AuthError) && n < 2 });

/** Narxtop o'zgarishi: so'rov, keyin ro'yxatni yangilash. */
export function useNarxtopMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ path, method = 'POST', body }: { path: string; method?: string; body?: unknown }) => apiCall<unknown>(`/narxtop${path}`, method, body ?? {}),
    onSettled: () => qc.invalidateQueries({ queryKey: ['narxtop'] }),
  });
}

/** Himoyalangan faylni (Excel hisobot, ssenariy fayli) yuklab olish. */
export async function downloadAuthed(path: string, fallback: string) {
  const r = await fetch(`${API}${path}`, { headers: { 'X-Lang': lang(), ...authHeader() }, cache: 'no-store' });
  if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error ?? 'Yuklab bo‘lmadi');
  const cd = r.headers.get('Content-Disposition') ?? '';
  const m = /filename\*=UTF-8''([^;]+)/.exec(cd);
  const a = document.createElement('a');
  a.href = URL.createObjectURL(await r.blob());
  a.download = m ? decodeURIComponent(m[1]) : fallback;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
