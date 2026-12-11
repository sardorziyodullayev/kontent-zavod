import { useNavigate } from '@tanstack/react-router';
import { ChevronDown, ExternalLink, Film, KeyRound, Link2, Plus } from 'lucide-react';
import { BRANDS, DAY, allPosts, bestSlots, brandOf, fmtDate, fmtDur, fmtFull, fmtNum, followersAt, platformMeta, postStats, scopeState, slotLabel, type Brand, type ExtChannel, type Platform, type State } from '@/core';
import { ask } from '@/components/ask';
import { Pf, Sparkline, pcolor } from '@/components/bits';
import { BrandMark } from '@/components/brand';
import { BrandCounts, brandStats } from '@/components/factory-now';
import { useAppState } from '@/components/shell';
import { Button } from '@/components/ui/button';
import { Card, CardHead, Tag } from '@/components/ui/primitives';
import { useAct, useNow } from '@/lib/data';
import { openModal, setScope } from '@/lib/ui';

const code = 'rounded-[5px] bg-surface-2 px-[5px] py-px font-mono text-[12.5px]';
const h2 = 'font-display text-[17px] font-semibold tracking-[-0.02em]';

/** Kontent kanali: kim uchun, qanday joylanadi va videolari qaysi bosqichda. */
function BrandCard({ b, full, now }: { b: Brand; full: State; now: number }) {
  const navigate = useNavigate();
  return (
    <Card className="flex flex-col gap-4">
      <div className="flex items-start gap-3">
        <BrandMark id={b.id} size={48} />
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-[16px] leading-tight font-semibold">{b.name}</h3>
          <p className="truncate text-[12.5px] text-muted">{b.handle ?? 'Manzil hali berilmagan'}</p>
        </div>
        <Tag tone={b.auto ? 'good' : 'neutral'}>{b.auto ? 'Avtomatik' : 'Qo‘lda'}</Tag>
      </div>
      <p className="text-[13px] text-ink-2">{b.focus}. {b.format}.</p>
      <BrandCounts s={brandStats(full, b, now)} />
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[12.5px]">{b.platforms.map((id) => <Pf key={id} id={id} />)}</div>
      <p className="text-[12.5px] text-muted">{b.auto ? 'Ulangan akkauntlarga worker jadval bo‘yicha o‘zi joylaydi.' : 'Akkaunti ulanmagan: vaqti kelganda panel eslatadi, siz joylab, havolasini kiritasiz.'}</p>
      <div className="mt-auto flex flex-wrap gap-2">
        <Button size="sm" onClick={() => { setScope(b.id); void navigate({ to: '/videolar' }); }}><Film size={14} />Videolari</Button>
        <Button size="sm" onClick={() => openModal({ type: 'new', brand: b.id })}><Plus size={14} />Yangi video</Button>
      </div>
    </Card>
  );
}

function AccountCard({ pl, state, now }: { pl: Platform; state: State; now: number }) {
  const act = useAct();
  const meta = platformMeta(pl.id);
  const f = followersAt(state, pl.id, now), f30 = followersAt(state, pl.id, now - 30 * DAY);
  const posts = allPosts(state).filter(({ p }) => p.platform === pl.id && p.status === 'published' && p.publishedAt! >= now - 30 * DAY);
  const views = posts.reduce((a, { p }) => a + postStats(p, now).views, 0);
  const best = bestSlots(state, now, pl.id, 1)[0];
  const left = pl.tokenExpiresAt ? pl.tokenExpiresAt - now : null;
  const hist: number[] = [];
  for (let d = 29; d >= 0; d -= 2) hist.push(followersAt(state, pl.id, now - d * DAY));
  const rows: [string, string][] = [['Postlar (30 kun)', String(posts.length)], ['Ko‘rishlar (30 kun)', fmtNum(views)], ['O‘rtacha / post', fmtNum(posts.length ? views / posts.length : 0)], ['Eng yaxshi vaqt', best ? slotLabel(best.slot) : 'hali noma’lum']];
  return (
    <Card>
      <div className="mb-3 flex items-center gap-2.5">
        <span className="grid size-[34px] shrink-0 place-items-center rounded-[9px] text-xs font-bold text-white" style={{ background: pcolor(pl.id) }}>{meta.short}</span>
        <div className="min-w-0"><b className="block truncate text-[14.5px]">{meta.name}</b><span className="block truncate text-xs text-muted">{pl.handle}</span></div>
        <Tag tone={left != null && left < 7 * DAY ? 'warning' : 'good'} className="ml-auto">{left != null && left < 7 * DAY ? (left > 0 ? `Token ${fmtDur(left)}da tugaydi` : 'Token muddati tugagan') : 'Ulangan'}</Tag>
      </div>
      <div className="flex items-end justify-between gap-2.5">
        <div>
          <div className="text-xs text-muted">Obunachilar</div>
          <div className="text-[30px] font-semibold tracking-[-0.025em]">{fmtFull(f)}</div>
          <div className="text-[12.5px] text-muted">{f - f30 > 0 ? <b className="font-semibold text-good-text">+{fmtFull(f - f30)}</b> : 'o‘zgarmagan'} 30 kunda</div>
        </div>
        <Sparkline values={hist} w={110} h={36} color={pcolor(pl.id)} accent={pcolor(pl.id)} />
      </div>
      <div className="mt-3.5">
        {rows.map(([k, v]) => <div key={k} className="flex justify-between border-b border-line py-[7px] text-[13px] last:border-b-0"><span className="text-ink-2">{k}</span><b>{v}</b></div>)}
      </div>
      <div className="mt-3.5 flex flex-wrap gap-2">
        {/* kalitning o'zi serverda (.env) turadi: bu tugma faqat muddat eslatmasini yangilaydi */}
        {left != null && <Button size="sm" onClick={async () => (await ask(`${meta.name} tokenini serverda yangiladingizmi? Panel keyingi eslatmani 60 kundan keyin beradi.`, { ok: 'Ha, yangiladim' })) && act.mutate({ type: 'platform.update', payload: { id: pl.id, patch: { connected: true } } })}><KeyRound size={14} />Token yangilandi</Button>}
        <Button size="sm" variant="danger" onClick={async () => (await ask(`${meta.name} «ulanmagan» deb belgilansinmi? Panel bu akkauntni rejalashda taklif qilmaydi.`, { danger: true, ok: 'Uzish' })) && act.mutate({ type: 'platform.update', payload: { id: pl.id, patch: { connected: false } } })}>Uzish</Button>
      </div>
    </Card>
  );
}

export function PlatformsPage() {
  const { full } = useAppState();
  const now = useNow(60_000);
  const act = useAct();
  const pm = scopeState(full, 'pixelmind');
  const on = pm.platforms.filter((p) => p.connected), off = pm.platforms.filter((p) => !p.connected);
  return (
    <div className="grid gap-4">
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{BRANDS.map((b) => <BrandCard key={b.id} b={b} full={full} now={now} />)}</div>

      <h2 className={`${h2} mt-3 flex items-center gap-2.5`}><BrandMark id="pixelmind" size={24} />{brandOf('pixelmind').name} akkauntlari</h2>
      {on.length > 0 && <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{on.map((pl) => <AccountCard key={pl.id} pl={pl} state={pm} now={now} />)}</div>}
      {off.length > 0 && (
        <Card>
          <CardHead title="Ulanmagan" sub="kaliti serverga kiritilgach belgilang" />
          <div className="divide-y divide-line">
            {off.map((pl) => (
              <div key={pl.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 py-2.5">
                <Pf id={pl.id} /><span className="min-w-0 truncate text-[13px] text-muted">{pl.handle}</span>
                <Button size="sm" className="ml-auto" onClick={async () => (await ask(`${platformMeta(pl.id).name} kaliti serverga kiritilganmi? «Ulangan» deb belgilansa, worker shu akkauntga joylashga urinadi.`, { ok: 'Ha, ulangan' })) && act.mutate({ type: 'platform.update', payload: { id: pl.id, patch: { connected: true } } })}><Link2 size={14} />Ulandi deb belgilash</Button>
              </div>
            ))}
          </div>
        </Card>
      )}

      {!!full.channels?.length && <h2 className={`${h2} mt-3`}>Kuzatiladigan YouTube kanallar</h2>}
      {full.channels?.map((c) => <ChannelCard key={c.key} c={c} now={now} />)}

      <details className="card group mt-3">
        <summary className="flex cursor-pointer list-none items-center gap-3 p-5 [&::-webkit-details-marker]:hidden">
          <span className="min-w-0 flex-1"><b className="block text-[15px] font-semibold">Akkaunt qanday ulanadi</b><span className="text-[12.5px] text-muted">Har platforma uchun kerakli API va ruxsatlar</span></span>
          <ChevronDown size={18} className="shrink-0 text-muted group-open:rotate-180" />
        </summary>
        <div className="px-5 pb-5">
        <div className="-mx-5 overflow-x-auto px-5">
          <table className="table">
            <thead><tr><th>Platforma</th><th>API</th><th>Nima kerak</th><th>Statistika</th></tr></thead>
            <tbody>
              <tr><td><Pf id="youtube" /></td><td>YouTube Data API v3</td><td>Google Cloud loyiha, OAuth client, <code className={code}>youtube.upload</code> ruxsati</td><td>YouTube Analytics API</td></tr>
              <tr><td><Pf id="instagram" /></td><td>Instagram Graph API</td><td>Business/Creator akkaunt, Facebook sahifaga bog‘langan, Meta ilova</td><td><code className={code}>/insights</code></td></tr>
              <tr><td><Pf id="tiktok" /></td><td>TikTok Content Posting API</td><td>TikTok for Developers ilova, audit (ommaviy joylash uchun)</td><td>Display API</td></tr>
              <tr><td><Pf id="telegram" /></td><td>Telegram Bot API</td><td>@BotFather token, botni kanalga admin qilish</td><td>post ko‘rishlari</td></tr>
              <tr><td><Pf id="facebook" /></td><td>Facebook Graph API</td><td>Sahifa tokeni, <code className={code}>pages_manage_posts</code></td><td>Page Insights</td></tr>
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-[12.5px] text-muted">Kalitlarni <code className={code}>.env</code> faylga yozing (namuna: <code className={code}>.env.example</code>). Panel kalitlarni hech qachon brauzerga yubormaydi.</p>
        </div>
      </details>
    </div>
  );
}

const PRIVACY = { public: ['good', 'Ochiq'], unlisted: ['neutral', 'Havola orqali'], private: ['warning', 'Yopiq'] } as const;
const mmss = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

/** Zavod joylamaydigan, faqat statistikasi kuzatiladigan YouTube kanal (worker: YT_CHANNELS). */
function ChannelCard({ c, now }: { c: ExtChannel; now: number }) {
  const back = (days: number) => [...c.history].reverse().find((h) => h.t <= now - days * DAY) ?? c.history[0];
  const h30 = back(30);
  const spark = c.history.filter((h) => h.t >= now - 30 * DAY).map((h) => h.subs);
  const stale = now - c.syncedAt > 2 * 3600e3;
  const tiles: [string, number, number][] = [['Obunachilar', c.subscribers, c.subscribers - (h30?.subs ?? c.subscribers)], ['Ko‘rishlar', c.views, c.views - (h30?.views ?? c.views)]];
  return (
    <Card>
      <div className="mb-3 flex flex-wrap items-center gap-2.5">
        {c.thumb ? <img src={c.thumb} alt="" className="size-[34px] rounded-full" /> : <span className="grid size-[34px] place-items-center rounded-full text-xs font-bold text-white" style={{ background: pcolor('youtube') }}>YT</span>}
        <div><b className="block text-[14.5px]">{c.title}</b><span className="text-xs text-muted">{c.handle} · YouTube · faqat statistika</span></div>
        <Tag tone={stale ? 'warning' : 'good'} className="ml-auto" title={new Date(c.syncedAt).toLocaleString('ru-RU')}>{stale ? 'Yangilanmayapti' : 'Yangilangan'} {fmtDur(c.syncedAt - now)}</Tag>
        <a href={`https://www.youtube.com/${c.handle.startsWith('@') ? c.handle : 'channel/' + c.id}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[13px] text-ink-2 hover:text-ink"><ExternalLink size={14} />Kanal</a>
      </div>
      <div className="flex flex-wrap items-end gap-x-8 gap-y-3">
        {tiles.map(([k, v, d]) => (
          <div key={k}>
            <div className="text-xs text-muted">{k}</div>
            <div className="text-[30px] font-semibold tracking-[-0.025em]">{fmtFull(v)}</div>
            <div className="text-[12.5px] font-semibold">{d > 0 ? <span className="text-good-text">▲ +{fmtFull(d)}</span> : <span className="text-muted">—</span>} <span className="font-normal text-muted">30 kunda</span></div>
          </div>
        ))}
        <div>
          <div className="text-xs text-muted">Videolar</div>
          <div className="text-[30px] font-semibold tracking-[-0.025em]">{c.videos.length}</div>
          <div className="text-[12.5px] text-muted">{c.videos.filter((v) => v.privacy === 'public').length} tasi ochiq</div>
        </div>
        {spark.length > 1 && <Sparkline values={spark} w={140} h={40} color={pcolor('youtube')} accent={pcolor('youtube')} />}
      </div>
      {c.videos.length > 0 && (
        <div className="-mx-5 mt-4 overflow-x-auto px-5">
          <table className="table">
            <thead><tr><th>Video</th><th>Holat</th><th>Sana</th><th>Davomiylik</th><th className="text-right">Ko‘rishlar</th><th className="text-right">Layk</th><th className="text-right">Izoh</th></tr></thead>
            <tbody>
              {c.videos.map((v) => {
                const [tone, label] = v.privacy === 'private' && v.publishAt ? (['accent', 'Rejalangan'] as const) : PRIVACY[v.privacy];
                return (
                  <tr key={v.id}>
                    <td className="max-w-[380px]"><a href={`https://youtu.be/${v.id}`} target="_blank" rel="noreferrer" className="line-clamp-1 hover:underline">{v.title}</a></td>
                    <td><Tag tone={tone}>{label}</Tag></td>
                    <td className="whitespace-nowrap">{fmtDate(v.publishAt ?? v.publishedAt)}</td>
                    <td>{mmss(v.duration)}</td>
                    <td className="text-right font-semibold">{fmtNum(v.views)}</td>
                    <td className="text-right">{fmtNum(v.likes)}</td>
                    <td className="text-right">{fmtNum(v.comments)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}
