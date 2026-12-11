// Zavod holati: ish rejimi, kanallar qatori va bosqichlar chizig'i.
import { Link, useNavigate } from '@tanstack/react-router';
import { AlertTriangle, ChevronRight } from 'lucide-react';
import { BRANDS, DAY, STAGES, fmtTime, readiness, relDay, type Brand, type Stage, type State } from '@/core';
import type { AppData } from '@/lib/data';
import { setScope } from '@/lib/ui';
import { cn } from '@/lib/utils';
import { BrandMark } from './brand';
import { Card, CardHead } from './ui/primitives';

type Mode = { label: string; sub: string; tone: 'live' | 'sim' | 'demo' };
function modeOf(data: AppData): Mode {
  if (data.mode === 'demo') return { label: 'Demo rejim', sub: 'ma’lumot brauzerda', tone: 'demo' };
  if (data.state.workspace.autoPublish) return { label: 'Simulyatsiya', sub: 'joylash sinov rejimida', tone: 'sim' };
  return { label: 'Avtopilot yoqilgan', sub: 'PixelMind jadval bo‘yicha', tone: 'live' };
}

/** Yon menyu pastidagi bitta qator: joylash rejimi (bosilsa konveyer ochiladi). */
export function AutopilotBadge({ data }: { data: AppData }) {
  const m = modeOf(data);
  return (
    <Link to="/konveyer" className="flex items-center gap-2.5 rounded-[16px] bg-surface-2 px-3 py-2.5 hover:bg-surface-3">
      <span className={cn('grid size-7 shrink-0 place-items-center rounded-[9px]', m.tone === 'live' ? 'bg-accent' : 'bg-surface-3')}>
        <span className={cn('size-2 rounded-[2px]', m.tone === 'live' ? 'bg-accent-ink' : m.tone === 'sim' ? 'bg-warning' : 'bg-muted')} />
      </span>
      <span className="min-w-0 flex-1 leading-tight"><b className="block truncate text-[13px] font-semibold">{m.label}</b><span className="block truncate text-[11.5px] text-muted">{m.sub}</span></span>
      <ChevronRight size={15} className="shrink-0 text-muted" />
    </Link>
  );
}

export const inWork = (s: Stage) => s === 'script' || s === 'production' || s === 'editing';

/** Bitta kanal bo'yicha qisqa hisob. */
export function brandStats(full: State, b: Brand, now: number) {
  const videos = full.videos.filter((v) => v.brand === b.id);
  const next = videos.flatMap((v) => v.posts.filter((p) => p.status === 'scheduled').map((p) => ({ v, p }))).sort((a, c) => a.p.scheduledAt - c.p.scheduledAt)[0];
  return {
    total: videos.length,
    idea: videos.filter((v) => v.status === 'idea').length,
    work: videos.filter((v) => inWork(v.status)).length,
    ready: videos.filter((v) => v.status === 'ready' || v.status === 'scheduled').length,
    live: videos.filter((v) => v.status === 'published').length,
    late: videos.filter((v) => readiness(v) < 1 && v.posts.some((p) => p.status === 'scheduled' && p.scheduledAt - now < 2 * DAY)).length,
    next,
  };
}

export function BrandCounts({ s }: { s: ReturnType<typeof brandStats> }) {
  return (
    <dl className="grid grid-cols-4 gap-1">
      {([['G‘oya', s.idea], ['Ishda', s.work], ['Tayyor', s.ready], ['Chiqdi', s.live]] as const).map(([k, n]) => (
        <div key={k} className="min-w-0">
          <dt className="truncate text-[11.5px] text-muted">{k}</dt>
          <dd className={cn('text-[22px] leading-tight font-semibold tracking-[-0.03em] tnum', !n && 'text-muted')}>{n}</dd>
        </div>
      ))}
    </dl>
  );
}

/** "Hammasi" ko'rinishida: har kanal bitta karta, bosilsa shu kanalga o'tadi. */
export function ChannelsRow({ full, now }: { full: State; now: number }) {
  return (
    <div className="-mx-3 flex snap-x gap-3 overflow-x-auto px-3 [scrollbar-width:none] md:mx-0 md:grid md:grid-cols-3 md:gap-4 md:overflow-visible md:px-0">
      {BRANDS.map((b) => {
        const s = brandStats(full, b, now);
        return (
          <button key={b.id} onClick={() => setScope(b.id)} className="card lift grid w-[78vw] shrink-0 snap-center grid-cols-[minmax(0,1fr)] content-start gap-3.5 p-4 text-left md:w-auto" aria-label={`${b.name} kanalini ochish`}>
            <span className="flex items-center gap-3">
              <BrandMark id={b.id} size={36} />
              <span className="min-w-0 flex-1 leading-tight"><b className="block truncate text-[14.5px] font-semibold">{b.name}</b><span className="block truncate text-[12px] text-muted">{b.focus}</span></span>
              {s.late > 0 ? <span className="inline-flex items-center gap-1 text-[12px] font-semibold text-critical-text" title="2 kun ichida chiqishi kerak, hali tayyor emas"><AlertTriangle size={14} />{s.late}</span> : <ChevronRight size={16} className="text-muted" />}
            </span>
            <BrandCounts s={s} />
            <span className="truncate border-t border-line pt-2.5 text-[12.5px] text-muted">
              {s.next ? <>Keyingisi: <b className="font-semibold text-ink">{relDay(s.next.p.scheduledAt, now).toLowerCase()}, {fmtTime(s.next.p.scheduledAt)}</b></> : 'Rejada video yo‘q'}
            </span>
          </button>
        );
      })}
    </div>
  );
}

/** Bosqichlar chizig'i: g'oyadan joylashgacha nechta video qayerda turibdi. */
export function Pipeline({ state }: { state: State }) {
  const n = Object.fromEntries(STAGES.map((s) => [s.id, state.videos.filter((v) => v.status === s.id).length])) as Record<Stage, number>;
  return (
    <Card>
      <CardHead title="Ishlab chiqarish" sub={`${state.videos.length} ta video, bosqichni bosing`} />
      <ol className="grid grid-cols-2 gap-2 max-sm:[&>li:last-child]:col-span-2 sm:grid-cols-4 lg:grid-cols-7" aria-label="Bosqichlar">
        {STAGES.map((s, i) => (
          <li key={s.id} className="min-w-0">
            <StageLink id={s.id} className={cn('block h-full w-full rounded-[14px] px-3 py-2.5 text-left transition-colors', n[s.id] ? 'bg-surface-2 hover:bg-surface-3' : 'border border-dashed border-line hover:bg-surface-2')}>
              <span className="block truncate text-[11.5px] text-muted">{i + 1}. {s.name}</span>
              <b className={cn('block text-[22px] leading-tight font-semibold tracking-[-0.02em] tnum', !n[s.id] && 'text-muted')}>{n[s.id]}</b>
            </StageLink>
          </li>
        ))}
      </ol>
    </Card>
  );
}
function StageLink({ id, className, children }: { id: Stage; className: string; children: React.ReactNode }) {
  const navigate = useNavigate();
  return <button className={className} title="Shu bosqichdagi videolar" onClick={() => void navigate({ to: '/videolar', search: { status: id } })}>{children}</button>;
}
