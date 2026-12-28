import { useState } from 'react';
import { View } from 'react-native';
import * as A from '../core/actions';
import type { Calc } from '../core/calc';
import { fmtDay, fmtWeekday } from '../core/date';
import { longLow } from '../core/mood';
import { CHECKUPS, checkupRange, dayIn, inPast, isPregnantDay, weeksText } from '../core/pregnancy';
import type { Day } from '../core/types';
import { edit, openSheet, useStore, type Sheet } from '../store';
import { Button, Notice, Txt } from '../ui/base';
import { Chips, SymptomChips } from '../ui/Chips';
import { Input } from '../ui/Field';
import { hasMeasures, Measures } from '../ui/Measures';
import { NoteBox } from '../ui/NoteBox';
import { Panel } from '../ui/Panel';
import { PickerField } from '../ui/PickerField';
import { MoodRow, Questions } from '../ui/Questions';
import { MedRows, TrackerRows } from '../ui/Trackers';

const titleOf = (n: Day) => `${fmtDay(n)} ${fmtWeekday(n)}`;
export const LowNotice = () => (
  <Notice title="Son iki hafta zor geçmiş görünüyor.">
    Düşük ruh hali iki haftadan uzun sürdüğünde bir doktorla ya da ruh sağlığı uzmanıyla konuşmak iyi gelebilir. Kendini güvende hissetmiyorsan hemen 112’yi ara ya da yakınındaki birine haber ver.
  </Notice>
);
/** Gelecek bir gün için söylenenler. */
export function futureLines(c: Calc, n: Day): string[] {
  const p = c.data.plan.geb;
  if (p) {
    const d = dayIn(p, n);
    return [
      n === p.dt ? 'Tahmini doğum günü.' : '',
      d <= 294 ? `${weeksText(d)} oluyor.` : 'Bu gün takvimin dışında kalıyor.',
      ...CHECKUPS.flatMap((k, i) => {
        const [a, b] = checkupRange(p, i);
        return n >= a && n <= b && !p.kont.includes(i) ? [`${k.name} bu aralıkta öneriliyor.`] : [];
      }),
      ...p.ran.filter((r) => r.n === n).map((r) => `Randevun var: ${r.ad}.`),
    ].filter(Boolean);
  }
  if (c.cycle.next && c.T > c.cycle.next.to) return ['Beklediğin regl daha yazılmadı. Başlayınca sonraki günler de hesaplanır.'];
  const guess = c.expected().get(n);
  const f = guess === 2 ? undefined : c.fertile().days.get(n);
  return [
    guess === 2 ? 'Tahmine göre regl günü olabilir.' : guess ? 'Regl erken başlarsa ya da geç biterse bugünü kapsayabilir.' : 'Bu gün için regl beklenmiyor.',
    f ? `${f === 2 ? 'Tahmini yumurtlama günü.' : 'Tahmini doğurgan gün.'} Korunmak için kullanılmaz.` : '',
  ].filter(Boolean);
}
/** Geçmiş bir günün döngüdeki ya da hamilelikteki yeri. */
export function placeOf(c: Calc, n: Day): string {
  const { plan } = c.data;
  if (plan.geb && isPregnantDay(plan, n)) return `Hamileliğin ${weeksText(dayIn(plan.geb, n))}`;
  if (inPast(plan, n)) return 'Hamilelik takvimi dönemi';
  const { last, rounds, waiting } = c.cycle;
  if (last && n >= last.start) return waiting && n > last.end + 14 ? 'Regl bekleniyor' : `Döngünün ${n - last.start + 1}. günü`;
  const r = rounds.find((x) => n >= x.start && n < x.start + x.len);
  return r ? `Döngünün ${n - r.start + 1}. günü` : 'İlk kayıtlı reglden önce';
}

export function DaySheet({ n, back }: { n: Day; back?: Sheet }) {
  const calc = useStore((s) => s.calc);
  const { T, data: { plan } } = calc;
  if (n > T) {
    const lines = futureLines(calc, n);
    const next = calc.cycle.next;
    return (
      <Panel title={titleOf(n)} back={back}>
        <View style={{ gap: 6 }}>{lines.map((x, i) => <Txt key={x} w={i ? 400 : 600}>{x}</Txt>)}</View>
        {plan.geb
          ? <Button title="Bu güne randevu ekle" onPress={() => openSheet({ kind: 'checkups', n, back: { kind: 'day', n } })} id="randevu-ekle" />
          : <Txt mut>{next ? `Tahmin ±${next.margin} gün oynayabilir. ` : ''}Gelecek günlere kayıt eklenemez.</Txt>}
      </Panel>
    );
  }
  const here: Sheet = { kind: 'day', n, back };
  return (
    <Panel title={titleOf(n)} sub={placeOf(calc, n)} back={back} footer={<Button title="Tamam" onPress={() => openSheet(back ?? null)} id="tamam" />}>
      <Questions n={n} back={here} />
      <SymptomChips n={n} list={plan.geb && isPregnantDay(plan, n) ? 'belG' : 'bel'} />
      {hasMeasures(plan.ayar.kapali) && <View style={{ gap: 8 }}><Txt w={600} size={19} accessibilityRole="header">Ölçüler</Txt><Measures n={n} /></View>}
      {plan.ilac.length > 0 && <View style={{ gap: 8 }}><Txt w={600}>İlaç ve vitaminler</Txt><MedRows n={n} /></View>}
      {plan.takip.length > 0 && <View style={{ gap: 8 }}><Txt w={600}>Kendi takiplerin</Txt><TrackerRows n={n} /></View>}
      <NoteBox n={n} title="Not" />
    </Panel>
  );
}
export function MoodSheet({ n, back }: { n: Day; back?: Sheet }) {
  const low = useStore((s) => longLow(s.data.log, s.today));
  return (
    <Panel title={titleOf(n)} sub="Nasıl hissettin?" back={back} footer={<Button title="Tamam" onPress={() => openSheet(back ?? null)} id="tamam" />}>
      <MoodRow n={n} />
      {low && <LowNotice />}
      <Chips n={n} list="duy" title="Ne hissettin?" placeholder="Kendin ekle" />
      <Chips n={n} list="etk" title="Ne etkiledi?" placeholder="Kendin ekle" />
      <NoteBox n={n} title="Kısa not" />
    </Panel>
  );
}
/** Genelde kaç gün sürdüğü; üç döngü dolana kadar tahmin buna dayanır. */
export function LengthSheet() {
  const saved = useStore((s) => s.data.plan.tipik);
  const [len, setLen] = useState(saved ? String(saved) : '');
  const [error, setError] = useState('');
  const save = () => setError(edit((d) => A.setUsual(d, len), { say: 'Kaydedildi', sheet: null }) ?? '');
  return (
    <Panel title="Döngün genelde kaç gün sürüyor?" footer={<Button title="Kaydet" onPress={save} id="kaydet" />}>
      <Txt mut>Bir reglin ilk gününden sonrakinin ilk gününe kadar geçen süre.</Txt>
      <Input value={len} onChangeText={(x) => { setLen(x); setError(''); }} onSubmitEditing={save} keyboardType="number-pad" maxLength={2} placeholder="Örneğin 28" accessibilityLabel="Döngün genelde kaç gün sürüyor" returnKeyType="done" testID="uzunluk" />
      {!!error && <Txt w={600} size={15} accessibilityLiveRegion="polite">{error}</Txt>}
      <Txt mut size={15}>Boş bırakırsan ilk döngülerin kullanılır, onlar da yoksa 28 gün varsayılır. Üç döngüden sonra hep kendi ortalaman geçerli olur.</Txt>
    </Panel>
  );
}
/** Son reglin ilk gününü sonradan yazmak için. */
export function FirstSheet() {
  const T = useStore((s) => s.today);
  const [first, setFirst] = useState(T - 10);
  const save = () => edit((d) => A.begin(d, T, first, A.FIRST_BLEED, d.plan.tipik), { say: `Kaydedildi, regl ${A.FIRST_BLEED} gün varsayıldı`, sheet: null, undo: true });
  return (
    <Panel title="Son reglin ne zaman başladı?" footer={<Button title="Kaydet" onPress={save} id="kaydet" />}>
      <PickerField mode="date" label="İlk gün" value={first} onChange={setFirst} min={T - A.FIRST_MAX} max={T} />
      <Txt mut>Günleri sonra Takvim’den düzeltebilirsin.</Txt>
    </Panel>
  );
}
