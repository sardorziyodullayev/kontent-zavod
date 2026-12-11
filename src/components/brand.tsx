// PixelMind belgisi: piksellardan "P", ichida 45° burilgan "g'oya" pikseli (brand/logo-lime.svg bilan bir xil to'r).
import { brandOf, type BrandId } from '@/core';
import { cn } from '@/lib/utils';

const GRID = ['XXXX.', 'X...X', 'X.o.X', 'X...X', 'XXXX.', 'X....', 'X....'];

export function PixelLogo({ size = 32, className, tile = true }: { size?: number; className?: string; tile?: boolean }) {
  const cell = 86, gap = 10, sq = cell - gap, w = 5 * cell - gap, h = 7 * cell - gap;
  const x0 = (800 - w) / 2 + cell * 0.12, y0 = (800 - h) / 2;
  return (
    <svg width={size} height={size} viewBox="0 0 800 800" className={cn('shrink-0', className)} aria-hidden="true">
      {tile && <rect width="800" height="800" rx="176" fill="var(--accent)" />}
      {GRID.flatMap((row, r) => [...row].map((c, i) => {
        if (c === '.') return null;
        const x = x0 + i * cell, y = y0 + r * cell;
        if (c === 'o') {
          const d = sq * 0.78, cx = x + sq / 2, cy = y + sq / 2;
          return <rect key={`${r}-${i}`} x={cx - d / 2} y={cy - d / 2} width={d} height={d} rx={7} fill="var(--accent-ink)" transform={`rotate(45 ${cx} ${cy})`} />;
        }
        return <rect key={`${r}-${i}`} x={x} y={y} width={sq} height={sq} rx={12} fill="var(--accent-ink)" />;
      }))}
    </svg>
  );
}

// ONGORA belgisi — foydalanuvchining asl faylidagi aniq yo'llar (ONGORA-logo-square.svg): qayta chizilmaydi, rangi ham o'sha.
const ONGORA: [string, number, number][] = [
  ['M 39,-2 A 39,52 0 1 1 39,102 A 39,52 0 1 1 39,-2 Z M 39,15 A 17,35 0 1 0 39,85 A 17,35 0 1 0 39,15 Z', 0, 0],
  ['M 0,0 L 23,0 L 49,55.319 L 49,0 L 70,0 L 70,100 L 49,100 L 21,42.857 L 21,100 L 0,100 Z', 84.5, 0],
  ['M 67.983,15.205 A 39,52 0 1 0 77.935,47 L 39,47 L 39,67 L 53.86,67 A 17,35 0 1 1 53.271,30.981 Z', 161, 0],
  ['M 39,-2 A 39,52 0 1 1 39,102 A 39,52 0 1 1 39,-2 Z M 39,15 A 17,35 0 1 0 39,85 A 17,35 0 1 0 39,15 Z', 0, 112],
  ['M 0,0 L 21,0 L 21,100 L 0,100 Z M 21,0 L 30,0 A 33,33.5 0 0 1 30,67 L 21,67 L 21,47 L 30,47 A 14,13.5 0 0 0 30,20 L 21,20 Z M 21,56 L 42,56 L 68,100 L 47,100 Z', 84.5, 112],
  ['M 32,0 L 48,0 L 80,100 L 59,100 L 51.96,78 L 28.04,78 L 21,100 L 0,100 Z M 40,40.625 L 45.56,58 L 34.44,58 Z', 159, 112],
];
function OngoraLogo({ size, className }: { size: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 1080 1080" className={cn('shrink-0', className)} aria-hidden="true">
      <rect width="1080" height="1080" rx="238" fill="#F6F2EB" />
      <g transform="translate(210,250.042) scale(2.762)" fill="#000" fillRule="evenodd">{ONGORA.map(([d, x, y], i) => <path key={i} d={d} transform={`translate(${x},${y})`} />)}</g>
    </svg>
  );
}

// NEGA LAB belgisi — studiyadagi "nega" yoyi (nega_lab/src/components/Logo.tsx bilan bir xil yo'l va ranglar).
function NegaLabLogo({ size, className }: { size: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 160 160" className={cn('shrink-0', className)} aria-hidden="true">
      <rect width="160" height="160" rx="35" fill="#101B2D" />
      <g transform="translate(42,30)">
        <path d="M 8 34 C 8 14 22 4 38 4 C 56 4 68 16 68 32 C 68 48 54 54 44 60 C 38 64 38 70 38 78" fill="none" stroke="#B7F34A" strokeWidth={10} strokeLinecap="round" />
        <circle cx={38} cy={93} r={6.5} fill="#B7F34A" />
      </g>
    </svg>
  );
}

/** Kanal belgisi: ro'yxat, filtr va kartalarda bir xil ko'rinadi. */
export function BrandMark({ id, size = 24, className }: { id: BrandId; size?: number; className?: string }) {
  return (
    <span className={cn('inline-flex shrink-0', className)} title={brandOf(id).name}>
      {id === 'ongora' ? <OngoraLogo size={size} /> : id === 'negalab' ? <NegaLabLogo size={size} /> : <PixelLogo size={size} />}
    </span>
  );
}

export const BRAND = { name: 'PixelMind', product: 'PixelMind Studio', tagline: 'AI kontent zavodi', handle: '@pixelminduz', owner: 'Sardor' } as const;
