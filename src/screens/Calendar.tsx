import { useState } from 'react';
import { View } from 'react-native';
import * as A from '../core/actions';
import { bled } from '../core/cycle';
import { fmtDay, fmtRange, fmtWeekday, MONTHS, type Month } from '../core/date';
import { FLOW, nameOf } from '../core/lists';
import { CHECKUPS, checkupRange, dayIn, weekStart } from '../core/pregnancy';
import type { Calc } from '../core/calc';
import type { Day } from '../core/types';
import * as touch from '../platform/touch';
import { edit, openSheet, say, setMonth, setSettings, useStore } from '../store';
import { Button, Card, LinkButton, RowButton, Tap, TIGHT, Txt } from '../ui/base';
import { ChartCard, DayRows, Stats } from '../ui/charts';
import { MonthGrid, MonthHead, monthAt } from '../ui/MonthGrid';
import type { Theme } from '../ui/palette';
import { useTheme } from '../ui/theme';

type Mark = 'dolu' | 'leke' | 'beklenen' | 'belki' | '';
/** Bir takvim gününün görünüşü ve ekran okuyucuya söylenen hali. */
export function dayView(c: Calc, n: Day) {
  const { data: { plan, log }, T } = c;
  const g = log[n] ?? {};
  const p = plan.geb;
  const guess = p ? undefined : c.expected().get(n);
  const age = p ? dayIn(p, n) : -1;
  const inside = age >= 0 && age <= 294;
  const week = p && inside ? weekStart(p, n) : 0;
  const visits = p?.ran.filter((r) => r.n === n) ?? [];
  const checkup = !!p && inside && n >= T && CHECKUPS.some((_, i) => {
    if (p.kont.includes(i)) return false;
    const [a, b] = checkupRange(p, i);
    return n >= a && n <= b;
  });
  const due = p?.dt === n;
  const fertile = p || bled(g) || guess === 2 ? undefined : c.fertile().days.get(n);
  const mark: Mark = bled(g) ? 'dolu' : g.f === 's' ? 'leke' : due ? 'beklenen' : inside && n > T && age >= 259 && age < 294 ? 'belki' : guess === 2 ? 'beklenen' : guess ? 'belki' : '';
  const written = Object.keys(g).some((k) => k !== 'f');
  const text = [
    fmtDay(n),
    bled(g) ? `kanama: ${nameOf(FLOW, g.f!)}` : g.f === 's' ? 'leke' : guess === 2 ? 'tahmini regl' : guess ? 'erken ya da geç olabilir' : '',
    week ? `${week}. hafta başlıyor` : '', due ? 'tahmini doğum günü' : '', checkup ? 'kontrol aralığı' : '',
    visits.length ? `randevu: ${visits.map((v) => v.ad).join(', ')}` : '',
    fertile === 2 ? 'tahmini yumurtlama' : fertile ? 'tahmini doğurgan gün' : '',
    written ? 'kayıt var' : '', n === T ? 'bugün' : '',
  ].filter(Boolean).join(', ');
  return { mark, week, visit: visits.length > 0, bar: checkup || !!fertile, peak: fertile === 2, written, today: n === T, text };
}
export const paint = (t: Theme, m: Mark) =>
  ({
    dolu: { backgroundColor: t.acc, borderColor: t.acc },
    leke: { backgroundColor: t.soft, borderColor: t.soft },
    beklenen: { backgroundColor: t.soft, borderColor: t.acc, borderStyle: 'dashed' },
    belki: { borderColor: t.mid, borderStyle: 'dashed' },
    '': { borderColor: 'transparent' },
  } as const)[m];

function Cell({ n, d, marking }: { n: Day; d: number; marking: boolean }) {
  const t = useTheme();
  const v = dayView(useStore((s) => s.calc), n);
  const T = useStore((s) => s.today);
  const ink = v.mark === 'dolu' ? t.on : t.ink;
  const press = () => {
    if (!marking) return openSheet({ kind: 'day', n });
    if (n > T) return say('Gelecek günlere kayıt eklenemez');
    touch.tap();
    edit((x) => A.toggleBleed(x, n));
  };
  /* Dokunma alanı görünen kareden geniştir, sütunun tamamını kaplar. */
  return (
    <Tap
      id={`gun-${n}`} onPress={press} label={v.text} state={{ disabled: marking && n > T, ...(marking ? { checked: v.mark === 'dolu' } : {}) }} role={marking ? 'checkbox' : 'button'}
      style={{ paddingHorizontal: 2 }}
    >
      <View style={{ borderRadius: 15, borderWidth: 2, borderColor: v.today ? t.ink : 'transparent', padding: 1.5 }}>
        <View
          style={[{ minHeight: 44, justifyContent: 'center', borderRadius: 11, borderWidth: 1.5, alignItems: 'center', opacity: marking && n > T ? 0.45 : 1 }, paint(t, v.mark), v.peak && { borderColor: t.acc, borderStyle: 'solid' }, v.visit && { borderColor: t.acc, borderWidth: 2.5, borderStyle: 'solid' }]}
        >
          <Txt size={16} line={20} w={v.today || v.mark === 'dolu' ? 700 : 400} c={ink} maxFontSizeMultiplier={TIGHT}>{d}</Txt>
          {v.bar && <View style={{ position: 'absolute', top: 3, width: 18, height: 3, borderRadius: 2, backgroundColor: t.acc }} />}
          {v.week ? <Txt size={11} line={13} w={600} c={v.mark === 'dolu' ? t.on : t.acc} style={{ position: 'absolute', bottom: 1 }} maxFontSizeMultiplier={1}>{v.week}. h</Txt>
            : v.written && <View style={{ position: 'absolute', bottom: 4, width: 5, height: 5, borderRadius: 3, backgroundColor: v.mark === 'dolu' ? t.on : t.acc }} />}
        </View>
      </View>
    </Tap>
  );
}

type KeyKind = Mark | 'cizgi' | 'tepe' | 'randevu' | 'nokta';
function Legend({ items }: { items: [KeyKind, string][] }) {
  const t = useTheme();
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 16, rowGap: 6 }} accessible accessibilityLabel={`İşaretler: ${items.map((x) => x[1]).join(', ')}`}>
      {items.map(([k, title]) => (
        <View key={title} style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}>
          <View style={[{ width: 16, height: 16, borderRadius: 5, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' }, k === 'tepe' ? { borderColor: t.acc } : k === 'randevu' ? { borderColor: t.acc, borderWidth: 2.5 } : k === 'cizgi' || k === 'nokta' ? { borderColor: 'transparent' } : paint(t, k)]}>
            {(k === 'cizgi' || k === 'tepe') && <View style={{ width: k === 'tepe' ? 8 : 16, height: 3, borderRadius: 2, backgroundColor: t.acc }} />}
            {k === 'nokta' && <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: t.acc }} />}
          </View>
          <Txt size={15} mut>{title}</Txt>
        </View>
      ))}
    </View>
  );
}

/** Beklenen üç reglin tahmini ilk günleri. */
function NextPeriods() {
  const { next, T } = useStore((s) => s.calc.cycle);
  if (!next?.starts.length) return null;
  const away = (n: Day) => (n > T ? `${n - T} gün sonra` : n === T ? 'bugün' : 'bugünlerde başlayabilir');
  return (
    <ChartCard title="Sıradaki regller" text="Tahmini ilk günler. Uzaktakiler daha az kesindir." small>
      <DayRows rows={next.starts.map((n) => ({ key: String(n), date: n, when: fmtDay(n), name: `${fmtWeekday(n)}, ${away(n)}`, sub: `${fmtRange(n - next.margin, n + next.margin)} arasında olabilir` }))} />
    </ChartCard>
  );
}
/** Görünen aydaki kayıtların sayısı. */
function MonthSummary({ month }: { month: Month }) {
  const log = useStore((s) => s.data.log);
  const pregnant = useStore((s) => !!s.data.plan.geb);
  const days = Array.from({ length: month.days }, (_, i) => log[month.first + i]).filter((g) => !!g && Object.keys(g).length > 0);
  if (!days.length) return null;
  return (
    <ChartCard title={`${MONTHS[month.m]} özeti`}>
      <Stats items={[
        ...(pregnant ? [] : [{ value: String(days.filter(bled).length), title: 'regl günü' }]),
        { value: String(days.length), title: 'kayıtlı gün' },
        { value: String(days.filter((g) => (g?.p ?? 0) > 0).length), title: 'ağrılı gün' },
      ]} />
    </ChartCard>
  );
}

export function Calendar() {
  const T = useStore((s) => s.today);
  const shift = useStore((s) => s.month);
  const plan = useStore((s) => s.data.plan);
  const [marking, setMarking] = useState(false);
  const month = monthAt(T, shift);
  const p = plan.geb;
  const fertile = !p && plan.ayar.dogurgan && !plan.ayar.hormon;
  const keys: [KeyKind, string][] = p
    ? [['randevu', 'Randevu'], ['cizgi', 'Kontrol aralığı'], ['beklenen', 'Tahmini doğum'], ['belki', '37 ile 42. hafta arası'], ['nokta', 'Kayıt var']]
    : [['dolu', 'Kaydedilen'], ['beklenen', 'Tahmini'], ['belki', 'Erken ya da geç olabilir'], ...(fertile ? ([['cizgi', 'Doğurgan günler'], ['tepe', 'Tahmini yumurtlama']] as [KeyKind, string][]) : []), ['nokta', 'Kayıt var']];
  return (
    <>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 48 }}>
        <Txt size={32} line={38} w={700} accessibilityRole="header">Takvim</Txt>
        {!!shift && <LinkButton title="Bugüne dön" onPress={() => setMonth(0)} id="bugune-don" style={{ alignSelf: 'center' }} />}
      </View>
      <Card style={{ padding: 12, gap: 14 }}>
        <MonthHead month={month} onPrev={() => setMonth(shift - 1)} onNext={() => setMonth(shift + 1)} />
        <MonthGrid month={month} cell={(n, d) => <Cell n={n} d={d} marking={marking} />} />
        {marking ? (
          <View style={{ gap: 10 }}>
            <Txt size={16}>Regl olan günlere tek tek dokun. İkinci dokunuş kaldırır.</Txt>
            <Button title="Bitti" onPress={() => setMarking(false)} id="isaret-bitti" />
          </View>
        ) : (
          <>
            <Legend items={keys} />
            {p && <Txt mut size={15}>Sayının altındaki “h”, yeni haftanın başladığı gün.</Txt>}
            {fertile && <Txt mut size={15}>Doğurgan günler tahmindir, korunmak için kullanılmaz.</Txt>}
          </>
        )}
      </Card>
      {!marking && (
        <>
          {!p && <Button kind="soft" title="Regl günlerini işaretle" onPress={() => setMarking(true)} id="isaretle" />}
          {!p && <NextPeriods />}
          <MonthSummary month={month} />
          <Card><RowButton icon="defter" first title="Günlük" sub="Bütün kayıtların, notların ve arama" onPress={() => openSheet({ kind: 'journal' })} id="gunluk" /></Card>
          <Txt mut>{p ? 'Gelecek bir güne dokunup randevu ekleyebilirsin. Geçmiş günlerin kaydı da buradan düzelir.' : 'Geçmiş bir güne dokunup kaydını düzeltebilirsin. Tahmin hemen yenilenir.'}</Txt>
          {!p && !plan.ayar.dogurgan && !plan.ayar.hormon && <LinkButton title="Doğurgan günleri de göster" onPress={() => setSettings({ dogurgan: true })} id="dogurgan-ac" />}
        </>
      )}
    </>
  );
}
