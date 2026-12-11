// Qisqa xabarlar (pastda, 3 soniya): amal bajarildi yoki xato. Sahifani to'xtatmaydi va joylashuvni surmaydi.
import { Check, X } from 'lucide-react';
import { useSyncExternalStore } from 'react';
import { cn } from '@/lib/utils';

type Tone = 'ok' | 'error';
interface Item { id: number; text: string; tone: Tone }
let items: Item[] = [];
let seq = 0;
const subs = new Set<() => void>();
const set = (next: Item[]) => { items = next; subs.forEach((f) => f()); };

export function toast(text: string, tone: Tone = 'ok') {
  const id = ++seq;
  set([...items.filter((x) => x.text !== text), { id, text, tone }].slice(-3));
  setTimeout(() => set(items.filter((x) => x.id !== id)), tone === 'error' ? 6000 : 2600);
}

export function Toaster() {
  const list = useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => items);
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-5 z-[90] grid justify-items-center gap-2 px-4" aria-live="polite">
      {list.map((x) => (
        <div key={x.id} role={x.tone === 'error' ? 'alert' : 'status'} className="toast-in pointer-events-auto flex max-w-[min(520px,100%)] items-center gap-2.5 rounded-full bg-pill py-2.5 pr-5 pl-3 text-[13.5px] font-medium text-pill-ink shadow-pop">
          <span className={cn('grid size-5 shrink-0 place-items-center rounded-full', x.tone === 'error' ? 'bg-critical text-white' : 'bg-[#d4ff3a] text-[#141a00]')}>{x.tone === 'error' ? <X size={13} strokeWidth={3} /> : <Check size={13} strokeWidth={3} />}</span>
          {x.text}
        </div>
      ))}
    </div>
  );
}
