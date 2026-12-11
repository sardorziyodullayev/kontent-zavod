// Kanal tanlagich: "Hammasi · PixelMind · ONGORA · NEGA LAB". Tanlov hamma sahifada bir xil ishlaydi va eslab qolinadi.
import { useNavigate, useRouterState } from '@tanstack/react-router';
import { LayoutGrid } from 'lucide-react';
import { BRANDS, type Scope } from '@/core';
import { setScope, setUI, useUI } from '@/lib/ui';
import { cn } from '@/lib/utils';
import { BrandMark } from './brand';
import { NAV } from './nav';

const OPTIONS: { id: Scope; name: string }[] = [{ id: 'all', name: 'Hammasi' }, ...BRANDS.map((b) => ({ id: b.id, name: b.name }))];
const Mark = ({ id, size }: { id: Scope; size: number }) =>
  id === 'all' ? <span className="grid place-items-center rounded-[8px] bg-surface-3 text-ink" style={{ width: size, height: size }}><LayoutGrid size={size * 0.55} /></span> : <BrandMark id={id} size={size} />;

/** side — yon menyudagi 2×2 plitka, strip — telefonda sahifa tepasidagi qator. */
export function ScopeSwitch({ variant }: { variant: 'side' | 'strip' }) {
  const scope = useUI((s) => s.scope);
  const path = useRouterState({ select: (s) => s.location.pathname });
  const navigate = useNavigate();
  const pick = (id: Scope) => {
    setScope(id);
    setUI({ menu: false });
    // kanalga bog'liq bo'lmagan sahifada tanlansa, natija ko'rinadigan joyga o'tamiz
    if (!NAV.find((n) => n.to === path)?.scoped) void navigate({ to: '/' });
  };
  if (variant === 'strip') return (
    <div role="group" aria-label="Kanal" className="-mx-3 mb-3 flex gap-1.5 overflow-x-auto px-3 [scrollbar-width:none] lg:hidden">
      {OPTIONS.map((o) => (
        <button key={o.id} aria-pressed={scope === o.id} onClick={() => pick(o.id)} className={cn('flex h-10 shrink-0 items-center gap-2 rounded-full border border-transparent bg-surface pr-4 pl-2 text-[13px] font-medium text-ink-2', scope === o.id && 'border-ink text-ink')}>
          <Mark id={o.id} size={24} />{o.name}
        </button>
      ))}
    </div>
  );
  return (
    <div role="group" aria-label="Kanal" className="mb-3 grid grid-cols-2 gap-1 rounded-[18px] bg-surface-2 p-1">
      {OPTIONS.map((o) => (
        <button key={o.id} aria-pressed={scope === o.id} onClick={() => pick(o.id)} title={o.id === 'all' ? 'Hamma kanallar' : o.name}
          className={cn('flex h-10 min-w-0 items-center gap-1.5 rounded-[14px] px-1.5 text-[12px] font-medium text-ink-2 transition-colors hover:text-ink', scope === o.id && 'bg-surface text-ink shadow-card')}>
          <Mark id={o.id} size={22} /><span className="truncate">{o.name}</span>
        </button>
      ))}
    </div>
  );
}
