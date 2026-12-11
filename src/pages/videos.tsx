import { useNavigate, useSearch } from '@tanstack/react-router';
import { Download, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { ALL_TOPICS, FORMATS, PLATFORMS, STAGES, brandOf, fmtDate, fmtFull, fmtTime, pct, toCSV, videoStats, type PlatformId } from '@/core';
import { BrandMark } from '@/components/brand';
import { PChips, PostTag, StageTag } from '@/components/bits';
import { useAppState } from '@/components/shell';
import { Button } from '@/components/ui/button';
import { Card, CardHead } from '@/components/ui/primitives';
import { useNow } from '@/lib/data';
import { openVideo } from '@/lib/ui';
import { download, today } from '@/lib/utils';

import type { SortKey, VideoSearch } from './videos-search';
export { videoSearch } from './videos-search';

export function VideosPage() {
  const { state, scope } = useAppState();
  const now = useNow(60_000);
  const search = useSearch({ from: '/videolar' });
  const navigate = useNavigate({ from: '/videolar' });
  const set = (patch: Partial<VideoSearch>) => navigate({ search: (s: VideoSearch) => ({ ...s, ...patch }), replace: true });
  const [limit, setLimit] = useState(40);
  const sort = search.sort ?? 'date', dir = search.dir ?? -1;

  const rows = useMemo(() => {
    const q = (search.q ?? '').trim().toLowerCase();
    return state.videos
      .filter((v) => (!q || v.title.toLowerCase().includes(q) || v.topic.toLowerCase().includes(q))
        && (!search.platform || v.posts.some((p) => p.platform === search.platform))
        && (!search.topic || v.topic === search.topic) && (!search.format || v.format === search.format) && (!search.status || v.status === search.status))
      .map((v) => {
        const posts = search.platform ? v.posts.filter((p) => p.platform === search.platform) : v.posts;
        const s = videoStats(posts, now);
        const pubs = posts.filter((p) => p.publishedAt).map((p) => p.publishedAt!);
        const sch = posts.filter((p) => p.status === 'scheduled').map((p) => p.scheduledAt);
        const date = pubs.length ? Math.min(...pubs) : sch.length ? Math.min(...sch) : v.createdAt;
        return { v, s, date, posts, dated: pubs.length + sch.length > 0, scheduled: !pubs.length && sch.length > 0 };
      })
      .sort((a, b) => {
        const val = (r: typeof a) => ({ date: r.date, views: r.s.views, er: r.s.er, ret: r.s.retention, subs: r.s.subs, title: r.v.title })[sort];
        return (val(a) > val(b) ? 1 : val(a) < val(b) ? -1 : 0) * dir;
      });
  }, [state, now, search, sort, dir]);
  const tot = rows.reduce((a, r) => ({ views: a.views + r.s.views, subs: a.subs + r.s.subs }), { views: 0, subs: 0 });

  const Th = ({ k, label, right }: { k: SortKey; label: string; right?: boolean }) => (
    <th className={`cursor-pointer select-none hover:text-ink ${right ? 'r' : ''}`} aria-sort={sort === k ? (dir > 0 ? 'ascending' : 'descending') : 'none'} onClick={() => set({ sort: k, dir: sort === k ? (dir === 1 ? -1 : 1) : -1 })}>
      {label}{sort === k ? (dir > 0 ? ' ↑' : ' ↓') : ''}
    </th>
  );
  const filtered = !!(search.q || search.platform || search.topic || search.format || search.status);
  const topics = scope === 'all' ? ALL_TOPICS : brandOf(scope).topics;
  // kanal almashganda boshqa kanalning mavzusi tanlangan bo'lib qolmasin
  const staleTopic = !!search.topic && !topics.includes(search.topic);
  useEffect(() => { if (staleTopic) void navigate({ search: (s: VideoSearch) => ({ ...s, topic: undefined }), replace: true }); }, [staleTopic, navigate]);
  const dash = <span className="text-muted">—</span>;
  const selCls = 'input !h-9 min-w-0 sm:!w-auto';

  return (
    <>
      <div className="mb-4 grid grid-cols-2 items-center gap-2 sm:flex sm:flex-wrap">
        <input className="input !h-9 min-w-0 flex-[1_1_180px] max-sm:col-span-2" type="search" placeholder="Sarlavha yoki mavzu bo‘yicha qidirish…" aria-label="Qidirish" value={search.q ?? ''} onChange={(e) => set({ q: e.target.value || undefined })} />
        <select className={selCls} aria-label="Platforma" value={search.platform ?? ''} onChange={(e) => set({ platform: e.target.value || undefined })}><option value="">Barcha platformalar</option>{PLATFORMS.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
        <select className={selCls} aria-label="Mavzu" value={search.topic ?? ''} onChange={(e) => set({ topic: e.target.value || undefined })}><option value="">Barcha mavzular</option>{topics.map((t) => <option key={t}>{t}</option>)}</select>
        <select className={selCls} aria-label="Format" value={search.format ?? ''} onChange={(e) => set({ format: e.target.value || undefined })}><option value="">Barcha formatlar</option>{FORMATS.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}</select>
        <select className={selCls} aria-label="Holat" value={search.status ?? ''} onChange={(e) => set({ status: e.target.value || undefined })}><option value="">Barcha holatlar</option>{STAGES.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select>
        {filtered && <Button variant="ghost" onClick={() => void navigate({ search: { sort: search.sort, dir: search.dir }, replace: true })}><X size={15} />Tozalash</Button>}
      </div>
      <Card>
        <CardHead title={`${rows.length} ta video`} sub={tot.views ? `${fmtFull(tot.views)} ko‘rish · +${fmtFull(tot.subs)} obunachi` : filtered ? 'filtr bo‘yicha' : 'hali natija yo‘q'} right={<Button size="sm" title="Jadvalni Excel uchun yuklab olish" onClick={() => download(`kontent-zavod-${today()}.csv`, '﻿' + toCSV(state, now), 'text/csv;charset=utf-8')}><Download size={14} />CSV</Button>} />
        {/* telefonda keng jadval o'rniga ro'yxat */}
        <div className="-mx-2 sm:hidden">
          {rows.slice(0, limit).map((r) => (
            <button key={r.v.id} onClick={() => openVideo(r.v.id)} className="flex w-full items-center gap-3 rounded-xl px-2 py-2.5 text-left hover:bg-surface-2">
              <BrandMark id={r.v.brand} size={32} />
              <span className="min-w-0 flex-1">
                <b className="line-clamp-2 text-[13.5px] leading-snug font-medium">{r.v.title}</b>
                <span className="block truncate text-[12px] text-muted">{r.s.views ? `${fmtFull(r.s.views)} ko‘rish · ` : ''}{r.scheduled ? `${fmtDate(r.date)}, ${fmtTime(r.date)}` : r.v.topic}</span>
              </span>
              {r.posts.some((p) => p.status === 'failed' || p.status === 'missed') ? <PostTag s="failed" /> : <StageTag s={r.v.status} />}
            </button>
          ))}
        </div>
        <div className="-mx-5 overflow-x-auto px-5 max-sm:hidden">
          <table className="table">
            <thead><tr><Th k="title" label="Video" /><th>Platformalar</th><Th k="date" label="Joylangan / reja" /><Th k="views" label="Ko‘rishlar" right /><Th k="er" label="ER" right /><Th k="ret" label="Tomosha %" right /><Th k="subs" label="+Obunachi" right /><th>Holat</th></tr></thead>
            <tbody>
              {rows.slice(0, limit).map((r) => (
                <tr key={r.v.id} className="click" onClick={() => openVideo(r.v.id)}>
                  <td><div className="flex min-w-[240px] items-center gap-3"><BrandMark id={r.v.brand} size={32} /><div className="min-w-0"><button className="block max-w-[280px] truncate text-left 2xl:max-w-[420px] font-medium hover:underline" onClick={(e) => { e.stopPropagation(); openVideo(r.v.id); }}>{r.v.title}</button><span className="text-xs text-muted">{r.v.topic} · {r.v.format === 'long' ? 'uzun' : 'qisqa'}, {Math.floor(r.v.duration / 60)}:{String(r.v.duration % 60).padStart(2, '0')}</span></div></div></td>
                  <td>{r.posts.length ? <PChips ids={r.posts.map((p) => p.platform as PlatformId)} /> : dash}</td>
                  <td className="whitespace-nowrap">{!r.dated ? dash : <>{fmtDate(r.date, { weekday: true })}, <b>{fmtTime(r.date)}</b>{r.scheduled && <span className="block text-xs text-muted">rejada</span>}</>}</td>
                  <td className="r">{r.s.views ? fmtFull(r.s.views) : dash}</td>
                  <td className="r">{r.s.views ? pct(r.s.er) : dash}</td>
                  <td className="r">{r.s.views ? pct(r.s.retention, 0) : dash}</td>
                  <td className="r">{r.s.views ? `+${fmtFull(r.s.subs)}` : dash}</td>
                  <td>{r.posts.some((p) => p.status === 'failed' || p.status === 'missed') ? <PostTag s="failed" /> : <StageTag s={r.v.status} />}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!rows.length && <p className="py-8 text-center text-muted">{filtered ? 'Bu filtr bo‘yicha video yo‘q' : 'Bu kanalda hali video yo‘q'}</p>}
        {rows.length > limit && <div className="mt-3.5 text-center"><Button onClick={() => setLimit(limit + 40)}>Yana {Math.min(40, rows.length - limit)} ta ko‘rsatish</Button></div>}
      </Card>
    </>
  );
}
