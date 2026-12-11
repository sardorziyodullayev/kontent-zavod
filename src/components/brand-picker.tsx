// Formada kanal tanlash: belgisi va nomi bilan (radio tugmalar, klaviaturada ham ishlaydi).
import { BRANDS, type BrandId } from '@/core';
import { BrandMark } from './brand';

export function BrandPicker({ value, onChange }: { value: BrandId; onChange: (b: BrandId) => void }) {
  return (
    <fieldset className="grid gap-1.5">
      <legend className="mb-1.5 text-xs font-medium text-ink-2">Kanal</legend>
      <div className="grid grid-cols-3 gap-2">
        {BRANDS.map((b) => (
          <label key={b.id} className="flex min-w-0 cursor-pointer items-center gap-2.5 rounded-[14px] border border-line bg-surface p-2 text-[13px] font-medium hover:border-line-2 has-checked:border-ink has-checked:bg-surface-2 has-focus-visible:outline-2 has-focus-visible:outline-accent max-sm:flex-col max-sm:gap-1.5 max-sm:text-[12px]">
            <input type="radio" name="brand" className="sr-only" value={b.id} checked={value === b.id} onChange={() => onChange(b.id)} />
            <BrandMark id={b.id} size={30} /><span className="truncate">{b.name}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
