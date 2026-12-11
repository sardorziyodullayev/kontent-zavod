import { Link } from '@tanstack/react-router';
import { ArrowRight, Calendar, CalendarPlus, Eye, Film, Heart, Play, Plus, Send, UserPlus } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import {
  CHECKLIST, DAY, MONTHS_FULL, PLATFORMS, PLATFORM_IDS, TZ_OFFSET, allPosts, bestSlots, countdown, dailySeries, dayStart, fmtDate, fmtFull, fmtNum, fmtTime,
  bname, followersAt, forecastPost, kpis, local, localDow, localHour, pname, postStats, readiness, relDay, rowTotal, slotLabel, slotOf, stageName, upcomingQueue, videoStats, type State,
} from '@/core';
import { AlertsCard } from '@/components/alerts';
import { ask } from '@/components/ask';
import { BrandMark } from '@/components/brand';
import { ChannelsRow, Pipeline } from '@/components/factory-now';
import { BarRow, Delta, PChips, Pf, Sparkline, StatTile, pcolor } from '@/components/bits';
import { MultiLine } from '@/components/line-chart';
import { useAppState } from '@/components/shell';
import { Button, buttonClass } from '@/components/ui/button';
import { Card, CardHead, Empty, Meter, Segmented, Tag } from '@/components/ui/primitives';
import { useAct, useNow } from '@/lib/data';
import { openModal, openVideo, pfList, setUI, useUI, type Period } from '@/lib/ui';
import { cn } from '@/lib/utils';

export function PeriodFilters({ count }: { count?: string }) {
  const period = useUI((s) => s.period);
  const pf = useUI((s) => s.pf);
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Segmented label="Davr" value={period} onChange={(v) => setUI({ period: v as Period })} options={[7, 30, 90].map((d) => ({ value: d, label: `${d} kun` }))} />
      <select className="input !h-[34px] !w-auto" aria-label="Platforma" value={pf} onChange={(e) => setUI({ pf: e.target.value as typeof pf })}>
        <option value="all">Barcha platformalar</option>
        {PLATFORMS.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
      </select>
      {count && <span className="text-[12.5px] text-muted">{count}</span>}
    </div>
  );
}

function Countdown({ at }: { at: number }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const id = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(id); }, []);
  return <div className="text-4xl leading-none font-semibold tracking-[-0.03em] tnum">{countdown(at - now)}</div>;
}

/** Rejada hech narsa bo'lmasa: tayyorga eng yaqin videolar — keyingi qadam aniq ko'rinsin. */
function PickNext({ state }: { state: State }) {
  const list = state.videos.filter((v) => v.status !== 'published').sort((a, b) => readiness(b) - readiness(a)).slice(0, 4);
  return (
    <Card>
      <CardHead title="Keyingi ish" sub="rejada video yo‘q" right={list.length > 0 && <Button size="sm" variant="primary" onClick={() => openModal({ type: 'schedule', videoId: list[0].id })}><CalendarPlus size={14} />Rejalashtirish</Button>} />
      {list.length > 0 && <p className="mb-1 text-[13px] text-ink-2">Tayyorga eng yaqin videolar. Birini oching va yetishmayotgan bosqichni yakunlang.</p>}
      {list.map((v) => {
        const miss = CHECKLIST.find((c) => !v.checklist[c.id]);
        return (
          <button key={v.id} onClick={() => openVideo(v.id, 'ready')} className="-mx-2 flex w-[calc(100%+16px)] items-center gap-3 rounded-xl px-2 py-2.5 text-left hover:bg-surface-2">
            <BrandMark id={v.brand} size={30} />
            <span className="min-w-0 flex-1"><b className="block truncate text-[13.5px] font-medium">{v.title}</b><span className="block truncate text-[12px] text-muted">{stageName(v.status)}{miss ? ` · keyingi qadam: ${miss.name.toLowerCase()}` : ' · hammasi tayyor'}</span></span>
            <span className="flex w-[104px] shrink-0 items-center gap-2 max-sm:w-12"><Meter className="flex-1 max-sm:hidden" value={readiness(v)} /><span className="w-9 text-right text-[12px] font-semibold tnum">{Math.round(readiness(v) * 100)}%</span></span>
          </button>
        );
      })}
      {!list.length && <EmptyState title="Bu kanalda hali video yo‘q" text="Birinchi g‘oyani yozing, qolgan bosqichlar shu yerda ko‘rinadi."><Button size="sm" variant="primary" onClick={() => openModal({ type: 'new' })}><Plus size={14} />Yangi video</Button></EmptyState>}
    </Card>
  );
}

function NextVideo({ state, now }: { state: State; now: number }) {
  const act = useAct();
  const q = upcomingQueue(state, now)[0];
  if (!q) return <PickNext state={state} />;
  const v = state.videos.find((x) => x.id === q.videoId)!;
  const posts = v.posts.filter((p) => p.status === 'scheduled').sort((a, b) => a.scheduledAt - b.scheduledAt);
  const at = posts[0].scheduledAt;
  const r = readiness(v);
  const per = posts.map((p) => ({ p, f: forecastPost(state, now, v, p), best: bestSlots(state, now, p.platform, 1)[0] }));
  const sum = (k: 'mid' | 'lo' | 'hi' | 'subs' | 'subsLo' | 'subsHi') => per.reduce((a, x) => a + (x.f?.[k] ?? 0), 0);
  const conf = per.some((x) => x.f?.confidence === 'past') ? 'Past' : per.some((x) => x.f?.confidence === 'o‘rta') ? 'O‘rta' : 'Yuqori';
  const n = Math.min(...per.map((x) => x.f?.n ?? 0));
  const missing = CHECKLIST.filter((c) => !v.checklist[c.id]);
  return (
    <Card aria-label="Keyingi video">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0 flex-[1_1_320px]">
          <div className="eyebrow flex items-center gap-2"><BrandMark id={v.brand} size={20} />Keyingi video · {bname(v.brand)}</div>
          <h2 className="mt-2 mb-2.5 max-w-[30ch] font-display text-xl leading-tight font-semibold tracking-[-0.02em] sm:text-2xl">{v.title}</h2>
          <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1.5 text-[13px] text-ink-2"><PChips ids={posts.map((p) => p.platform)} /><span>{v.topic}</span><span>{v.format === 'long' ? 'Uzun video' : 'Qisqa video'}</span><span>Mas’ul: {v.owner}</span></div>
        </div>
        <div className="sm:text-right">
          <div className="eyebrow mb-1.5">{at > now ? 'Joylashgacha' : 'Joylash vaqti keldi'}</div>
          {at > now ? <Countdown at={at} /> : <div className="text-2xl font-semibold">{q.auto ? 'Navbatda' : 'Qo‘lda joylang'}</div>}
          <div className="mt-1.5 text-[13px] text-ink-2">{relDay(at, now)}, {fmtTime(at)} · Toshkent</div>
        </div>
      </div>

      <div className="mt-5">
        <div className="mb-2.5 flex items-baseline justify-between gap-3"><span><b className="text-[15px]">{Math.round(r * 100)}%</b> <span className="text-ink-2">tayyor</span></span><span className="text-right text-[12.5px] text-muted">{r >= 1 ? (q.auto ? 'Hammasi tayyor, vaqtida avtomatik chiqadi' : 'Hammasi tayyor, vaqti kelganda o‘zingiz joylaysiz') : `Yetishmaydi: ${missing.length} ta bosqich`}</span></div>
        <div className="grid grid-cols-4 gap-x-1 gap-y-3 sm:grid-cols-8">
          {CHECKLIST.map((c) => {
            const on = v.checklist[c.id];
            return (
              <button key={c.id} title={c.name} aria-pressed={on} onClick={() => act.mutate({ type: 'video.check', payload: { id: v.id, key: c.id, value: !on } })} className="group grid min-w-0 gap-[7px] text-left">
                <span className={cn('h-2 rounded group-hover:outline group-hover:outline-offset-1 group-hover:outline-line-2', on ? 'bg-accent' : 'bg-surface-3')} />
                <span className={cn('line-clamp-2 text-[11.5px] leading-tight', on ? 'text-ink-2' : 'text-muted')}>{c.name}</span>
              </button>
            );
          })}
        </div>
      </div>

      {per.some((x) => x.f) && <>
        <div className="mt-[18px] grid overflow-hidden rounded-[10px] border border-line bg-line sm:grid-cols-3" style={{ gap: 1 }}>
          {[
            ['Kutilayotgan ko‘rishlar', fmtNum(sum('mid')), `${fmtNum(sum('lo'))} – ${fmtNum(sum('hi'))}`],
            ['Yangi obunachilar', `+${fmtNum(sum('subs'))}`, `${fmtNum(sum('subsLo'))} – ${fmtNum(sum('subsHi'))}`],
            ['Prognoz ishonchi', conf, `${n} ta o‘xshash post asosida`],
          ].map(([k, val, rr]) => (
            <div key={k} className="bg-surface-2 px-3.5 py-3"><div className="text-[11.5px] text-muted">{k}</div><div className="mt-0.5 text-lg font-semibold tracking-[-0.01em]">{val}</div><div className="text-xs text-ink-2">{rr}</div></div>
          ))}
        </div>
        <div className="-mx-5 mt-3.5 overflow-x-auto px-5">
          <table className="table">
            <thead><tr><th>Platforma</th><th>Vaqt</th><th className="r">Prognoz (ko‘rish)</th><th className="r">+Obunachi</th><th>Shu platforma uchun eng yaxshi vaqt</th></tr></thead>
            <tbody>
              {per.map(({ p, f, best }) => (
                <tr key={p.id}>
                  <td><Pf id={p.platform} /></td><td>{fmtTime(p.scheduledAt)}</td>
                  <td className="r">{f ? `${fmtNum(f.lo)}–${fmtNum(f.hi)}` : '—'}</td><td className="r">{f ? `+${fmtNum(f.subs)}` : '—'}</td>
                  <td>{best ? <Tag tone={slotOf(localHour(p.scheduledAt)) === best.slot ? 'good' : 'neutral'}>{slotLabel(best.slot)}{slotOf(localHour(p.scheduledAt)) === best.slot && ' ✓'}</Tag> : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </>}

      <div className="mt-4 flex flex-wrap gap-2">
        <Button size="sm" variant="primary" onClick={() => openVideo(v.id, r < 1 ? 'ready' : undefined)}><Film size={15} />Videoni ochish</Button>
        {q.auto && <Button size="sm" onClick={async () => {
          if (!(await ask(`“${v.title}” barcha rejadagi platformalarga hozir joylansinmi?`, { ok: 'Joylash' }))) return;
          for (const p of posts) await act.mutateAsync({ type: 'post.publishNow', payload: { postId: p.id } });
        }}><Play size={15} />Hozir joylash</Button>}
        <Link to="/reja" className={buttonClass('ghost', 'sm')}><Calendar size={15} />Kalendar</Link>
      </div>
    </Card>
  );
}

function Kpis({ state, now }: { state: State; now: number }) {
  const period = useUI((s) => s.period);
  const pf = useUI((s) => s.pf);
  const pfs = pfList(pf, PLATFORM_IDS);
  const d = useMemo(() => {
    const k = kpis(state, now, period, pfs);
    const views = dailySeries(state, now - period * DAY, now, 'views', pfs).map(rowTotal);
    const subs = dailySeries(state, now - period * DAY, now, 'subs', pfs).map(rowTotal);
    const posts: number[] = [];
    for (let x = dayStart(now - (period - 1) * DAY); x <= now; x += DAY) posts.push(allPosts(state).filter(({ p }) => p.status === 'published' && pfs.includes(p.platform) && p.publishedAt! >= x && p.publishedAt! < x + DAY).length);
    return { k, views, subs, posts };
  }, [state, now, period, pf]); // eslint-disable-line react-hooks/exhaustive-deps
  const foot = `oldingi ${period} kunga`;
  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
      <StatTile accent icon={Eye} label="Ko‘rishlar" title={fmtFull(d.k.cur.views)} value={fmtNum(d.k.cur.views)} delta={<Delta cur={d.k.cur.views} prev={d.k.prev.views} />} foot={foot} spark={<Sparkline values={d.views} color="var(--accent-ink)" accent="var(--accent-ink)" />} />
      <StatTile icon={UserPlus} label="Yangi obunachilar" title={fmtFull(d.k.cur.subs)} value={`+${fmtNum(d.k.cur.subs)}`} delta={<Delta cur={d.k.cur.subs} prev={d.k.prev.subs} />} foot={foot} spark={<Sparkline values={d.subs} />} />
      <StatTile icon={Send} label="Joylashlar" value={fmtFull(d.k.cur.posts)} delta={<Delta cur={d.k.cur.posts} prev={d.k.prev.posts} />} foot={foot} spark={<Sparkline values={d.posts} />} />
      <StatTile icon={Heart} label="O‘rtacha ER" title="layk + izoh + ulashish + saqlash / ko‘rish" value={`${(d.k.cur.er * 100).toFixed(1)}%`} delta={<Delta cur={d.k.cur.er} prev={d.k.prev.er} />} foot={foot} />
    </div>
  );
}

export function ViewsChart({ state, now }: { state: State; now: number }) {
  const period = useUI((s) => s.period);
  const pf = useUI((s) => s.pf);
  const c = useMemo(() => {
    const pfs = pfList(pf, PLATFORM_IDS);
    const days = dailySeries(state, now - (period - 1) * DAY, now, 'views', pfs);
    return {
      labels: days.map((x) => fmtDate(x.day)),
      tips: days.map((x) => fmtDate(x.day, { weekday: true }) + (x.day === dayStart(now) ? ' · bugun, davom etmoqda' : '')),
      series: pfs.map((id) => ({ id, name: pname(id), color: pcolor(id), values: days.map((x) => x.values[id]) })),
    };
  }, [state, now, period, pf]);
  return (
    <Card>
      <CardHead title="Kunlik ko‘rishlar" sub="platformalar bo‘yicha, Toshkent vaqti" />
      {c.series.some((x) => x.values.some((n) => n > 0))
        ? <MultiLine labels={c.labels} tipLabels={c.tips} series={c.series} height={270} total aria="Kunlik ko‘rishlar" />
        : <EmptyState title="Statistika shu yerda chiqadi" text="Birinchi videolar joylangach, ko‘rishlar har 30 daqiqada platformalardan avtomatik olinadi." />}
    </Card>
  );
}

function PlatformShare({ state, now }: { state: State; now: number }) {
  const period = useUI((s) => s.period);
  const rows = useMemo(() => PLATFORMS.map((p) => ({
    ...p,
    views: dailySeries(state, now - period * DAY, now, 'views', [p.id]).reduce((a, r) => a + r.values[p.id], 0),
    f: followersAt(state, p.id, now),
    g: followersAt(state, p.id, now) - followersAt(state, p.id, now - period * DAY),
  })), [state, now, period]);
  const max = Math.max(...rows.map((r) => r.views), 1);
  return (
    <Card>
      <CardHead title="Platformalar" sub={max > 1 ? `${period} kunlik ko‘rishlar` : 'obunachilar'} />
      {max > 1 && <div className="grid gap-3">{[...rows].sort((a, b) => b.views - a.views).map((r) => <BarRow key={r.id} label={<Pf id={r.id} />} value={r.views} max={max} display={fmtNum(r.views)} color={pcolor(r.id)} title={`${r.name}: ${fmtFull(r.views)} ko‘rish`} />)}</div>}
      <div className={cn('-mx-5 overflow-x-auto px-5', max > 1 && 'mt-4')}>
        <table className="table">
          <thead><tr><th>Obunachilar</th><th className="r">Jami</th><th className="r">+{period} kun</th></tr></thead>
          <tbody>{rows.map((r) => <tr key={r.id}><td><Pf id={r.id} /></td><td className="r">{fmtFull(r.f)}</td><td className="r text-good-text">+{fmtNum(r.g)}</td></tr>)}</tbody>
        </table>
      </div>
    </Card>
  );
}

function Upcoming({ state, now }: { state: State; now: number }) {
  const groups = new Map<string, { v: State['videos'][number]; at: number; pfs: State['videos'][number]['posts'][number]['platform'][] }>();
  for (const { v, p } of allPosts(state)) {
    if (p.status !== 'scheduled' || p.scheduledAt > now + 7 * DAY) continue;
    const k = v.id + dayStart(p.scheduledAt);
    const g = groups.get(k) ?? { v, at: p.scheduledAt, pfs: [] };
    g.pfs.push(p.platform);
    g.at = Math.min(g.at, p.scheduledAt);
    groups.set(k, g);
  }
  const list = [...groups.values()].sort((a, b) => a.at - b.at);
  return (
    <Card>
      <CardHead title="Yaqin 7 kun" sub={`${list.length} ta video`} right={<Button size="sm" onClick={() => openModal({ type: 'schedule' })}><Plus size={14} />Rejalashtirish</Button>} />
      {list.map((g) => {
        const r = readiness(g.v);
        return (
          <button key={g.v.id + g.at} onClick={() => openVideo(g.v.id)} className="-mx-2 flex w-[calc(100%+16px)] items-center gap-3 rounded-xl px-2 py-[11px] text-left hover:bg-surface-2">
            <div className="w-[74px] shrink-0"><b className="block text-[13px]">{fmtTime(g.at)}</b><span className="text-xs text-muted">{relDay(g.at, now)}</span></div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 font-medium"><BrandMark id={g.v.brand} size={18} /><span className="truncate">{g.v.title}</span></div>
              <div className="mt-[5px] flex items-center gap-2.5"><PChips ids={g.pfs} /><Meter className="max-w-[120px] flex-1" value={r} tone={r < 1 && g.at - now < 2 * DAY ? 'crit' : r < 1 ? 'warn' : 'accent'} /><span className="text-xs text-muted">{Math.round(r * 100)}%</span></div>
            </div>
          </button>
        );
      })}
      {!list.length && <Empty>Bu hafta uchun reja yo‘q</Empty>}
    </Card>
  );
}

function Recent({ state, now, wide }: { state: State; now: number; wide?: boolean }) {
  const list = allPosts(state).filter(({ p }) => p.status === 'published').sort((a, b) => b.p.publishedAt! - a.p.publishedAt!).slice(0, 8);
  return (
    <Card>
      <CardHead title="Oxirgi joylanganlar" right={<Link to="/videolar" className={buttonClass('ghost', 'sm')}>Barchasi <ArrowRight size={14} /></Link>} />
      <div className="-mx-5 overflow-x-auto px-5">
        <table className="table">
          <thead><tr><th>Qachon</th><th>Platforma</th><th>Video</th><th className="r">Ko‘rish</th><th className="r">+Obun.</th></tr></thead>
          <tbody>
            {!list.length && <tr><td colSpan={5}><EmptyState title="Hali joylangan video yo‘q" text="Rejadagi videolar vaqti kelganda shu ro‘yxatga tushadi." /></td></tr>}
            {list.map(({ v, p }) => { const s = postStats(p, now); return (
              <tr key={p.id} className="click" onClick={() => openVideo(v.id)}>
                <td className="whitespace-nowrap">{relDay(p.publishedAt!, now)}, {fmtTime(p.publishedAt!)}</td><td><PChips ids={[p.platform]} /></td>
                <td><span className={cn('block truncate font-medium', wide ? 'max-w-[520px]' : 'max-w-[170px] 2xl:max-w-[280px]')}>{v.title}</span></td><td className="r">{fmtNum(s.views)}</td><td className="r">+{fmtNum(s.subs)}</td>
              </tr>
            ); })}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

export function EmptyState({ title, text, children }: { title: string; text: string; children?: React.ReactNode }) {
  return (
    <div className="grid place-items-center gap-2 px-4 py-10 text-center">
      <span className="grid grid-cols-3 gap-[3px]" aria-hidden="true">{[1, 0, 1, 0, 1, 0, 1, 0, 1].map((on, i) => <i key={i} className={cn('size-[7px] rounded-[2px]', on ? 'bg-accent' : 'bg-surface-3')} />)}</span>
      <div className="mt-1 font-semibold">{title}</div>
      <p className="max-w-[44ch] text-[13px] text-muted">{text}</p>
      {children}
    </div>
  );
}

function Goals({ state, now }: { state: State; now: number }) {
  const d = local(now);
  const mStart = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1) - TZ_OFFSET;
  const mEnd = Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1) - TZ_OFFSET;
  const frac = (now - mStart) / (mEnd - mStart);
  const sum = (m: 'views' | 'subs') => dailySeries(state, mStart, now, m).reduce((a, r) => a + rowTotal(r), 0);
  const subs = sum('subs'), views = sum('views');
  const wStart = dayStart(now) - localDow(now) * DAY;
  const week = new Set(allPosts(state).filter(({ p }) => (p.status === 'published' && p.publishedAt! >= wStart) || (p.status === 'scheduled' && p.scheduledAt < wStart + 7 * DAY)).map(({ v }) => v.id)).size;
  const G = ({ label, cur, goal, pace }: { label: string; cur: number; goal: number; pace?: number }) => (
    <div className="grid gap-[7px]">
      <div className="flex justify-between text-[13px]"><span>{label}</span><span><b className="font-semibold">{fmtNum(cur)}</b> <span className="text-muted">/ {fmtNum(goal)}</span></span></div>
      <Meter value={cur / goal} tone={pace != null && pace < goal * 0.9 ? 'warn' : 'accent'} />
      {pace != null && <div className="text-xs text-muted">Shu sur’atda oy oxirida: <b className="text-ink-2">{fmtNum(pace)}</b> {pace >= goal ? '— maqsadga yetiladi' : `— ${fmtNum(goal - pace)} yetmaydi`}</div>}
    </div>
  );
  return (
    <Card>
      <CardHead title="Maqsadlar" sub={MONTHS_FULL[d.getUTCMonth()]} right={<Link to="/sozlamalar" className={buttonClass('ghost', 'sm')}>O‘zgartirish</Link>} />
      <div className="grid gap-[18px]">
        <G label="Yangi obunachilar (oy)" cur={subs} goal={state.goals.monthlySubs} pace={subs / frac} />
        <G label="Ko‘rishlar (oy)" cur={views} goal={state.goals.monthlyViews} pace={views / frac} />
        <G label="Videolar (bu hafta, reja bilan)" cur={week} goal={state.goals.weeklyVideos} />
      </div>
    </Card>
  );
}

export function Activity({ state, now, n = 8 }: { state: State; now: number; n?: number }) {
  return (
    <Card>
      <CardHead title="Faoliyat jurnali" />
      {!state.activity.length && <Empty>Hali yozuv yo‘q</Empty>}
      {state.activity.slice(0, n).map((a, i) => (
        <div key={i} className="grid grid-cols-[54px_minmax(0,1fr)] gap-2.5 border-b border-line py-2 text-[13px] last:border-b-0">
          <time className="text-xs text-muted tnum">{Math.abs(now - a.t) < DAY ? fmtTime(a.t) : fmtDate(a.t)}</time><span>{a.text}</span>
        </div>
      ))}
    </Card>
  );
}

export function DashboardPage() {
  const { state, full, scope } = useAppState();
  const now = useNow(60_000);
  const planned = upcomingQueue(state, now).length > 0;
  const published = state.videos.some((v) => v.posts.some((p) => p.status === 'published'));
  const results = published && state.videos.some((v) => videoStats(v.posts, now).views > 0); // hammasi nol bo'lsa kartalar foydasiz

  const auto = scope === 'all' || scope === 'pixelmind';
  return (
    <div className="grid gap-4">
      {scope === 'all' && <ChannelsRow full={full} now={now} />}
      <Pipeline state={state} />
      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1.75fr)_minmax(0,1fr)]">
        <div className="grid min-w-0 gap-4">
          <NextVideo state={state} now={now} />
        </div>
        <AlertsCard state={state} now={now} limit={4} />
      </div>
      {(planned || published) && (
        <div className={cn('grid items-start gap-4', planned && published && 'lg:grid-cols-2')}>
          {planned && <Upcoming state={state} now={now} />}
          {published && <Recent state={state} now={now} wide={!planned} />}
        </div>
      )}
      {results ? (
        <section className="mt-3 grid gap-4" aria-label="Natijalar">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-[17px] font-semibold tracking-[-0.02em]">Natijalar</h2>
            <PeriodFilters />
          </div>
          <Kpis state={state} now={now} />
          <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]"><ViewsChart state={state} now={now} /><PlatformShare state={state} now={now} /></div>
        </section>
      ) : (
        <Card><EmptyState title="Natijalar birinchi ko‘rishlardan keyin chiqadi" text="Ko‘rishlar, obunachilar va eng yaxshi vaqtlar joylangan videolar asosida hisoblanadi." /></Card>
      )}
      <div className={cn('grid items-start gap-4', auto && 'lg:grid-cols-2')}>
        {auto && <Goals state={state} now={now} />}
        <Activity state={state} now={now} />
      </div>
    </div>
  );
}
