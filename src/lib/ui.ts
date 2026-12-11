// Interfeys holati (drawer, modal, filtrlar) — kichik tashqi store, useSyncExternalStore orqali.
import { useSyncExternalStore } from 'react';
import { isBrand, type BrandId, type PlatformId, type Scope } from '@/core';
import { ls } from './utils';

export type Modal = { type: 'new'; brand?: BrandId } | { type: 'schedule'; date?: number; videoId?: string } | null;
export type Period = 7 | 30 | 90;

interface UI {
  drawer: { id: string; section?: 'script' | 'ready' } | null;
  modal: Modal;
  palette: boolean;
  menu: boolean;
  period: Period;
  pf: 'all' | PlatformId;
  /** qaysi kanal ko'rinyapti (hamma sahifada bir xil, brauzerda eslab qolinadi) */
  scope: Scope;
  hidden: Record<string, boolean>;
  theme: 'dark' | 'light';
}

const savedScope = ls.get('kz-kanal');
let state: UI = {
  drawer: null, modal: null, palette: false, menu: false, period: 30, pf: 'all', scope: isBrand(savedScope) ? savedScope : 'all', hidden: {},
  theme: (document.documentElement.dataset.theme as 'dark' | 'light') ?? 'light',
};
const subs = new Set<() => void>();

export function setUI(patch: Partial<UI> | ((s: UI) => Partial<UI>)) {
  state = { ...state, ...(typeof patch === 'function' ? patch(state) : patch) };
  subs.forEach((f) => f());
}
export function useUI<T>(sel: (s: UI) => T): T {
  return useSyncExternalStore((f) => (subs.add(f), () => subs.delete(f)), () => sel(state));
}

export const openVideo = (id: string, section?: 'script' | 'ready') => setUI({ drawer: { id, section }, palette: false });
export const openModal = (modal: Modal) => setUI({ modal, palette: false });
export function setScope(scope: Scope) {
  ls.set('kz-kanal', scope);
  setUI({ scope, pf: 'all' });
}
export const pfList = (pf: UI['pf'], all: PlatformId[]) => (pf === 'all' ? all : [pf]);

export function setTheme(t: 'dark' | 'light' | 'system') {
  ls.set('kz-theme', t);
  const dark = t === 'dark' || (t === 'system' && matchMedia('(prefers-color-scheme: dark)').matches);
  const html = document.documentElement;
  html.classList.add('theme-fade');
  html.dataset.theme = dark ? 'dark' : 'light';
  setTimeout(() => html.classList.remove('theme-fade'), 400);
  setUI({ theme: dark ? 'dark' : 'light' });
}
