import { topInPhase } from '../core/analysis';
import { PHASES } from '../core/cycle';
import { fmtRange } from '../core/date';
import { openSheet, useStore } from '../store';
import { Button, Txt } from '../ui/base';
import { Parts, RangeRows } from '../ui/charts';
import { Group } from '../ui/Field';
import { Panel } from '../ui/Panel';
import { CountRows } from '../screens/analysis/Mood';

export function PhaseSheet() {
  const calc = useStore((s) => s.calc);
  const p = calc.phase();
  if (!p) return null;
  const { T } = calc;
  const top = topInPhase(calc.cycle, calc.data.log, p.id);
  return (
    <Panel title={PHASES[p.id].name} sub={PHASES[p.id].when} footer={<Button title="Tamam" onPress={() => openSheet(null)} id="tamam" />}>
      <Txt>{PHASES[p.id].text}</Txt>
      <Parts parts={p.spans.map((s) => ({ size: s.to - s.from + 1, done: Math.max(0, Math.min(1, (T - s.from + 1) / (s.to - s.from + 1))) }))} />
      <RangeRows rows={p.spans.map((s) => ({ name: PHASES[s.id].name, range: fmtRange(s.from, s.to), now: s.id === p.id }))} />
      <Group title="Sık görülenler"><Txt>{PHASES[p.id].often} Herkeste farklıdır.</Txt></Group>
      {!!top.length && <Group title="Bu evrede en çok yazdıkların"><CountRows list={top} /></Group>}
      <Txt mut size={15}>Evreler takvimden tahmin edilir. Yumurtlama genelde sonraki reglden 10–16 gün önce olur, burada 14 gün alındı. Hormonlu bir yöntem kullanıyorsan bu evreler geçerli olmaz, Ayarlar’dan kapatabilirsin.</Txt>
    </Panel>
  );
}
