import { createElement } from 'react';
import { fromIso, iso } from '../core/date';
import type { PickerProps } from './PickerField';
import { FONT } from './base';
import { Group } from './Field';
import { useTheme } from './theme';

/** Yalnız geliştirme sırasında tarayıcıda denemek için. */
export function PickerField(p: PickerProps) {
  const t = useTheme();
  const two = (n: number) => String(n).padStart(2, '0');
  return createElement(Group, { title: p.label, children: createElement('input', {
    type: p.mode,
    'aria-label': p.label,
    value: p.mode === 'date' ? iso(p.value) : `${two(Math.floor(p.value / 60))}:${two(p.value % 60)}`,
    ...(p.mode === 'date' ? { min: iso(p.min), max: iso(p.max) } : {}),
    onChange: (e: { target: { value: string } }) => {
      const v = e.target.value;
      if (!v) return;
      if (p.mode === 'date') {
        const n = fromIso(v);
        if (n !== null) p.onChange(Math.min(p.max, Math.max(p.min, n)));
      }
      else p.onChange(+v.slice(0, 2) * 60 + +v.slice(3, 5));
    },
    style: {
      minHeight: 52, boxSizing: 'border-box', width: '100%', borderRadius: 16, border: `1.5px solid ${t.field}`, background: t.card,
      color: t.ink, padding: '0 14px', fontSize: 17, fontFamily: FONT[400], colorScheme: t.dark ? 'dark' : 'light',
    },
  }) });
}
