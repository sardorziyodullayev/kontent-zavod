import { Link, Outlet, useRouter, useRouterState } from '@tanstack/react-router';
import { Menu, Moon, Plus, Search, Sun } from 'lucide-react';
import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { alerts, bname, localHour, scopeState } from '@/core';
import { AuthError, serverAlive, useAppData, useMe, useNow, type AppData, type MeInfo } from '@/lib/data';
import { NarxtopPage } from '@/pages/narxtop';
import { L, syncLang } from '@/lib/lang';
import { inTelegram } from '@/lib/telegram';
import { AskHost } from './ask';
import { ScopeSwitch } from './scope';
import { PageSkeleton, ShellSkeleton } from './skeleton';
import { Toaster } from './toast';
import { ForcePassword, LangSwitch, ProfileCard } from './profile';
import { Modal } from './ui/dialog';
import { openModal, setTheme, setUI, useUI } from '@/lib/ui';
import { cn } from '@/lib/utils';
import { Login } from './login';
import { AutopilotBadge } from './factory-now';
import { NAV } from './nav';
import { BRAND, BrandMark, PixelLogo } from './brand';
import { Button } from './ui/button';
// Faqat admin uchun kerak bo'ladigan og'ir qismlar (grafiklar, cmdk) alohida faylda yuklanadi.
const VideoSheet = lazy(() => import('./video-sheet').then((m) => ({ default: m.VideoSheet })));
const Dialogs = lazy(() => import('./dialogs').then((m) => ({ default: m.Dialogs })));
const CommandPalette = lazy(() => import('./command-palette').then((m) => ({ default: m.CommandPalette })));

function Sidebar({ data }: { data: AppData }) {
  const menu = useUI((s) => s.menu);
  const scope = useUI((s) => s.scope);
  const now = useNow(60_000);
  const crit = alerts(scopeState(data.state, scope), now).filter((a) => a.level === 'critical').length;
  return (
    <aside className={cn('fixed top-0 z-[60] flex h-dvh w-[280px] flex-col rounded-r-[26px] bg-surface px-3 py-4 shadow-pop transition-transform duration-200 ease-out lg:sticky lg:top-4 lg:z-10 lg:m-4 lg:mr-0 lg:h-[calc(100dvh-2rem)] lg:w-auto lg:translate-x-0 lg:rounded-[26px] lg:border lg:border-[var(--card-border)] lg:shadow-card lg:transition-none', menu ? 'translate-x-0' : '-translate-x-full')} aria-label="Asosiy menyu">
      <Link to="/" onClick={() => setUI({ menu: false })} className="flex items-center gap-3 px-2 pb-4 [@media(max-height:780px)]:pb-2.5">
        <PixelLogo size={36} />
        <span className="min-w-0">
          <span className="block truncate font-display text-[16px] leading-tight font-semibold tracking-[-0.02em]">{data.state.workspace.name}</span>
          <span className="text-[11.5px] text-muted">{BRAND.tagline}</span>
        </span>
      </Link>
      <ScopeSwitch variant="side" />
      <nav className="grid min-h-0 content-start gap-0.5 overflow-y-auto">
        {NAV.map((n, i) => (
          <div key={n.to}>
            {(i === 0 || NAV[i - 1].group !== n.group) && <div className={cn('px-3 pb-1 text-[11.5px] font-medium text-muted [@media(max-height:780px)]:h-2 [@media(max-height:780px)]:p-0 [@media(max-height:780px)]:text-[0px]', i > 0 && 'mt-2.5 [@media(max-height:780px)]:mt-0')}>{n.group}</div>}
            <Link to={n.to} onClick={() => setUI({ menu: false })} activeOptions={{ exact: n.to === '/' }}
              className="flex items-center gap-3 rounded-[13px] px-3 py-2 font-medium text-ink-2 transition-colors duration-150 hover:bg-surface-2 hover:text-ink data-[status=active]:bg-accent data-[status=active]:font-semibold data-[status=active]:text-accent-ink">
              <n.icon size={18} strokeWidth={1.9} className="shrink-0" />
              {n.name}
              {n.to === '/' && crit > 0 && <span className="ml-auto grid h-5 min-w-5 place-items-center rounded-full bg-critical px-1.5 text-[11px] font-bold text-white" title="Muhim ogohlantirishlar">{crit}</span>}
            </Link>
          </div>
        ))}
      </nav>
      <div className="mt-auto pt-2">
        <AutopilotBadge data={data} />
      </div>
    </aside>
  );
}

/** Server javob bermayotganda (masalan, yangilanish paytida): o'zi tekshirib turadi va tiklanishi bilan sahifani qayta ochadi. */
function ServerDown({ message }: { message?: string }) {
  useEffect(() => {
    const id = setInterval(() => void serverAlive().then((ok) => ok && location.reload()), 5000);
    return () => clearInterval(id);
  }, []);
  return (
    <div className="grid min-h-screen place-items-center px-4 text-center">
      <div className="card grid max-w-[420px] justify-items-center gap-3 p-7">
        <PixelLogo size={46} />
        <h1 className="font-display text-[18px] font-semibold">{L('Server javob bermayapti', 'Сервер не отвечает')}</h1>
        <p className="text-[13.5px] text-ink-2">{L('Yangilanish ketayotgan bo‘lishi mumkin, odatda 1–2 daqiqa. Tiklanishi bilan sahifa o‘zi ochiladi.', 'Возможно, идёт обновление, обычно 1–2 минуты. Страница откроется сама.')}</p>
        {message && <p className="text-[12px] text-muted">{message}</p>}
        <Button variant="primary" onClick={() => location.reload()}>{L('Qayta urinish', 'Повторить')}</Button>
      </div>
    </div>
  );
}

/** Kim kirganiga qarab: mijoz — faqat Narxtop bo'limi, admin — butun panel. */
export function Shell() {
  const me = useMe();
  if (me.error instanceof AuthError) return <Login message={me.error.message} />;
  if (me.error) return <ServerDown />;
  if (me.isLoading) return <ShellSkeleton />;
  syncLang(me.data ?? null);
  // Telegram Mini App ichida parolsiz kirilgan: vaqtinchalik parolni almashtirish ekrani ko'rsatilmaydi
  if (me.data?.mustChange && me.data.via === 'session' && !inTelegram()) return <ForcePassword name={me.data.name} />;
  if (me.data?.role === 'client') return <><ClientShell me={me.data} /><AskHost /><Toaster /></>;
  return <><AdminShell me={me.data ?? null} /><AskHost /><Toaster /></>;
}

export function NarxtopRoute() {
  const { data } = useMe();
  return <NarxtopPage me={data ?? null} />;
}

/** Ish beruvchi uchun: menyusiz, bitta sahifa — Narxtop vazifalari. */
function ClientShell({ me }: { me: MeInfo }) {
  const theme = useUI((s) => s.theme);
  const [profile, setProfile] = useState(false);
  useEffect(() => { document.title = `Narxtop · ${BRAND.product}`; }, []);
  return (
    <div className="mx-auto min-h-screen max-w-[1400px] px-3 md:px-6">
      <header className="sticky top-0 z-20 -mx-3 bg-page px-3 pt-3 pb-2 md:mx-0 md:px-0 md:pt-4">
        <div className="flex items-center gap-3 rounded-[22px] border border-[var(--card-border)] bg-surface py-2.5 pr-2.5 pl-3 shadow-card md:py-3 md:pl-4">
          <PixelLogo size={38} />
          <div className="min-w-0">
            <h1 className="truncate font-display text-[17px] font-semibold tracking-[-0.02em] sm:text-[20px]">Narxtop</h1>
            <div className="hidden truncate text-[12.5px] text-muted sm:block">{L('AI videolar: vazifalar, holat va hisobot', 'AI-видео: задачи, статусы и отчёт')} · {BRAND.name}</div>
          </div>
          <div className="ml-auto flex items-center gap-2">
            <LangSwitch />
            <Button size="icon" className="max-sm:hidden" aria-label="Mavzuni almashtirish" onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}>{theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}</Button>
            <button className="flex items-center gap-2.5 rounded-full py-1 pr-3 pl-1 hover:bg-surface-2" onClick={() => setProfile(true)} aria-label="Profil">
              <span className="grid size-9 place-items-center rounded-full bg-pill font-display text-[14px] font-semibold text-pill-ink">{me.name[0]?.toUpperCase()}</span>
              <span className="hidden text-left leading-tight sm:block"><b className="block text-[13px] font-semibold">{me.name}</b><span className="text-[11.5px] text-muted">{L('Profil va chiqish', 'Профиль и выход')}</span></span>
            </button>
          </div>
        </div>
      </header>
      <main className="pt-3 pb-16 md:pt-4"><NarxtopPage me={me} /></main>
      <Modal open={profile} onClose={() => setProfile(false)} title={L('Profil', 'Профиль')}><ProfileCard /></Modal>
    </div>
  );
}

function AdminShell({ me }: { me: MeInfo | null }) {
  const { data, error, isLoading } = useAppData();
  const router = useRouter();
  const scope = useUI((s) => s.scope);
  const path = useRouterState({ select: (s) => s.location.pathname });
  const menu = useUI((s) => s.menu);
  const theme = useUI((s) => s.theme);
  const page = NAV.find((n) => n.to === path) ?? NAV[0];
  const h = localHour(Date.now());
  const title = page.to === '/' ? `${h < 11 ? 'Xayrli tong' : h < 18 ? 'Xayrli kun' : 'Xayrli kech'}, ${BRAND.owner}` : page.name;
  useEffect(() => { document.title = `${page.name} · ${data?.state.workspace.name ?? BRAND.product}`; }, [page, data?.state.workspace.name]);

  // qolgan sahifalar fonda yuklab qo'yiladi: menyu bosilganda kutish bo'lmaydi
  const ready = !!data;
  useEffect(() => {
    if (!ready) return;
    const id = setTimeout(() => NAV.forEach((n) => void router.preloadRoute({ to: n.to }).catch(() => undefined)), 800);
    return () => clearTimeout(id);
  }, [ready, router]);

  if (!data) return isLoading ? <ShellSkeleton /> : <ServerDown message={(error as Error | null)?.message} />;

  return (
    <div className="grid min-h-screen grid-cols-1 lg:grid-cols-[264px_minmax(0,1fr)]">
      <Sidebar data={data} />
      {menu && <div className="fixed inset-0 z-[55] bg-black/50 lg:hidden" onClick={() => setUI({ menu: false })} />}
      <div className="w-full max-w-[1700px] min-w-0 px-3 md:px-6">
        <header className="sticky top-0 z-20 -mx-3 bg-page px-3 pt-3 pb-2 md:mx-0 md:px-0 md:pt-4">
          <div className="flex items-center gap-3 rounded-[22px] border border-[var(--card-border)] bg-surface py-2.5 pr-2.5 pl-3 shadow-card md:py-3 md:pl-5">
            <Button variant="ghost" size="icon" className="lg:hidden" aria-label="Menyu" onClick={() => setUI({ menu: true })}><Menu size={18} /></Button>
            <div className="min-w-0">
              <h1 className="flex items-center gap-2.5 font-display text-[16px] font-semibold tracking-[-0.02em] sm:text-[20px]">
                <span className="truncate">{page.to === '/' ? <><span className="sm:hidden">{page.name}</span><span className="max-sm:hidden">{title}</span></> : title}</span>
                {page.scoped && scope !== 'all' && <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-surface-2 py-1 pr-2.5 pl-1 font-sans text-[12px] font-semibold tracking-normal max-sm:hidden"><BrandMark id={scope} size={18} />{bname(scope)}</span>}
              </h1>
              <div className="hidden truncate text-[12.5px] text-muted sm:block">{page.to === '/narxtop' ? L(page.sub, 'Задачи работодателя, статусы, оплаты и отчёт Excel') : page.sub}</div>
            </div>
            <div className="ml-auto flex items-center gap-2">
              {/* til: Narxtop bo'limi (ish beruvchi bilan birga ko'riladigan sahifa) ikki tilda */}
              {path === '/narxtop' && <LangSwitch />}
              <button className="flex size-10 items-center gap-2.5 rounded-full bg-surface-2 text-muted hover:text-ink max-lg:justify-center lg:h-11 lg:w-[260px] lg:px-4" onClick={() => setUI({ palette: true })} aria-label="Qidirish">
                <span className="hidden text-[13px] lg:inline">Qidirish yoki buyruq…</span>
                <span className="ml-auto hidden rounded-md bg-surface px-1.5 text-[11px] leading-5 lg:inline">Ctrl K</span>
                <Search size={17} className="max-lg:mx-auto" />
              </button>
              <Button size="icon" className="max-sm:hidden md:size-11" aria-label="Mavzuni almashtirish" onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}>{theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}</Button>
              {path !== '/narxtop' && <Button variant="primary" className="max-sm:w-10 max-sm:justify-center max-sm:px-0 md:h-11" onClick={() => openModal({ type: 'new', brand: scope === 'all' ? undefined : scope })} aria-label="Yangi video"><Plus size={17} /><span className="hidden sm:inline">Yangi video</span></Button>}
              <div className="ml-1 hidden items-center gap-2.5 border-l border-line pl-3 xl:flex">
                <span className="grid size-10 place-items-center rounded-full bg-pill font-display text-[14px] font-semibold text-pill-ink">{(me?.name && me.via === 'session' ? me.name : BRAND.owner)[0]}</span>
                <span className="leading-tight"><b className="block text-[13px] font-semibold">{me?.name && me.via === 'session' ? me.name : BRAND.owner}</b><span className="text-[11.5px] text-muted">{BRAND.handle}</span></span>
              </div>
            </div>
          </div>
        </header>
        <main className="pt-2 pb-16">{page.scoped && <ScopeSwitch variant="strip" />}<Suspense fallback={<PageSkeleton />}><Outlet /></Suspense></main>
      </div>
      <Suspense fallback={null}>
        <VideoSheet state={data.state} />
        <Dialogs state={data.state} />
        <CommandPalette state={data.state} />
      </Suspense>
    </div>
  );
}

/** Sahifalar holatni shu hook orqali oladi (Shell uni yuklab bo'lgan). `state` — tanlangan kanal bo'yicha, `full` — hammasi. */
export function useAppState() {
  const data = useAppData().data!;
  const scope = useUI((s) => s.scope);
  const state = useMemo(() => scopeState(data.state, scope), [data.state, scope]);
  return { mode: data.mode, full: data.state, state, scope };
}
