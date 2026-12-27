import { useMemo, useState } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Path, Rect, Text as SvgText } from 'react-native-svg';
import { PHASE_IDS, PHASES } from '../../core/cycle';
import { fmtDay } from '../../core/date';
import { moodName } from '../../core/lists';
import { avgMood, effectsOf, ENOUGH, moodByPhase, moodCurve, moodsIn, moodYear, topFeelings } from '../../core/mood';
import { decimal, lower } from '../../core/text';
import type { Day } from '../../core/types';
import { openSheet, useStore } from '../../store';
import { FONT, Face, Options, Tap, TIGHT, Txt } from '../../ui/base';
import { BarRow, ChartCard, MoodScale, SideRow, tone } from '../../ui/charts';
import { MonthGrid, MonthHead, monthAt } from '../../ui/MonthGrid';
import { useTheme } from '../../ui/theme';

function MonthFaces() {
  const t = useTheme();
  const T = useStore((s) => s.today);
  const log = useStore((s) => s.data.log);
  const [shift, setShift] = useState(0);
  const month = monthAt(T, shift);
  const cell = (n: Day, d: number) => {
    const m = log[n]?.m;
    const num = <Txt size={13} line={16} w={n === T ? 700 : 400} c={n > T ? t.mut : t.ink} center maxFontSizeMultiplier={TIGHT}>{d}</Txt>;
    if (n > T) return <View style={{ minHeight: 48, alignItems: 'center', paddingTop: 3, opacity: 0.6 }}>{num}</View>;
    return (
      <Tap
        id={`duygu-${n}`} label={`${fmtDay(n)}, ${m ? moodName(m) : 'kayıt yok'}`} onPress={() => openSheet({ kind: 'mood', n })}
        style={{ minHeight: 48, alignItems: 'center', gap: 2, paddingTop: 2, borderRadius: 10, borderWidth: 1.5, borderColor: n === T ? t.ink : 'transparent' }}
      >
        {num}
        {m ? <Face m={m} size={25} /> : <View style={{ width: 24, height: 24, borderRadius: 12, borderWidth: 1.5, borderColor: t.line }} />}
      </Tap>
    );
  };
  return (
    <>
      <MonthHead month={month} onPrev={() => setShift(shift - 1)} onNext={() => setShift(shift + 1)} end={shift >= 0} />
      <MonthGrid month={month} cell={cell} />
    </>
  );
}
function YearGrid() {
  const t = useTheme();
  const T = useStore((s) => s.today);
  const log = useStore((s) => s.data.log);
  const rows = useMemo(() => moodYear(log, T), [log, T]);
  const all = useMemo(() => moodsIn(log, T - 365, T), [log, T]);
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={`Son 12 ay, ${all.length} kayıtlı gün${all.length ? `, ortalama ${moodName(avgMood(all))}` : ''}`}>
      <Svg width="100%" style={{ aspectRatio: 328 / 204 }} viewBox="0 0 328 204">
        {rows.map((r, i) => <SvgText key={r.title} x={0} y={i * 17 + 12} fontSize={12} fontFamily={FONT[400]} fill={t.mut}>{r.title.slice(0, 3)}</SvgText>)}
        {rows.flatMap((r, i) => r.days.map((d, k) => <Rect key={d.n} x={30 + k * 9.6} y={i * 17 + 2} width={8} height={12} rx={2} fill={d.m ? tone(t.acc, d.m) : t.fill} />))}
      </Svg>
    </View>
  );
}
function MoodCalendar() {
  const [view, setView] = useState<'ay' | 'yil'>('ay');
  return (
    <ChartCard title="Duygu takvimi" right={<Options id="duygu-gor" label="Görünüm" radio options={[['ay', 'Ay'], ['yil', 'Yıl']] as const} on={(v) => v === view} onPress={setView} />}>
      {view === 'ay' ? <MonthFaces /> : <YearGrid />}
      <MoodScale />
    </ChartCard>
  );
}
function CurveCard() {
  const t = useTheme();
  const T = useStore((s) => s.today);
  const log = useStore((s) => s.data.log);
  const x = useMemo(() => moodCurve(log, T), [log, T]);
  if (!x) return null;
  const X = (n: Day) => 66 + ((n - T + 29) / 29) * 256;
  const Y = (v: number) => 14 + ((5 - v) / 4) * 104;
  const change = x.diff === null ? '' : Math.abs(x.diff) < 0.15 ? ' Önceki 30 günle aynı düzeyde.' : ` Önceki 30 günden ${decimal(Math.abs(x.diff))} ${x.diff > 0 ? 'yüksek' : 'düşük'}.`;
  const label = { fontSize: 12, fontFamily: FONT[400], fill: t.mut } as const;
  return (
    <ChartCard title={`Son 30 günün ortalaması: ${lower(moodName(x.avg))}`} text={`${x.days.length} kayıt, 5 üzerinden ${decimal(x.avg)}.${change}`} small>
      <View accessible accessibilityRole="image" accessibilityLabel="Son 30 günün ruh hali çizgisi">
        <Svg width="100%" style={{ aspectRatio: 328 / 146 }} viewBox="0 0 328 146">
          {([[5, 'Çok iyi'], [3, 'Orta'], [1, 'Çok kötü']] as const).map(([v, title]) => (
            <Path key={v} d={`M66 ${Y(v)}H322`} stroke={t.line} strokeWidth={1} accessibilityLabel={title} />
          ))}
          {([[5, 'Çok iyi'], [3, 'Orta'], [1, 'Çok kötü']] as const).map(([v, title]) => <SvgText key={v} x={0} y={Y(v) + 4} {...label}>{title}</SvgText>)}
          {x.days.map((d) => <Circle key={d.n} cx={X(d.n)} cy={Y(d.m)} r={4} fill={t.mid} stroke={t.card} strokeWidth={1.5} />)}
          {x.line.length > 1 && <Path d={x.line.map((p, i) => `${i ? 'L' : 'M'}${X(p.n).toFixed(1)} ${Y(p.v).toFixed(1)}`).join('')} fill="none" stroke={t.acc} strokeWidth={2.5} strokeLinejoin="round" strokeLinecap="round" />}
          <SvgText x={66} y={142} {...label}>{fmtDay(T - 29)}</SvgText>
          <SvgText x={322} y={142} textAnchor="end" {...label}>Bugün</SvgText>
        </Svg>
      </View>
      <Txt mut size={15}>Noktalar günlük kayıtların, çizgi yedi günlük ortalama.</Txt>
    </ChartCard>
  );
}
function PhaseMood() {
  const calc = useStore((s) => s.calc);
  const x = useMemo(() => moodByPhase(calc.data, calc.cycle), [calc]);
  if (!x) return null;
  return (
    <ChartCard title="Evrelere göre ruh halin" text="Tamamlanan döngülerindeki ortalama, 5 üzerinden." small>
      {PHASE_IDS.map((k) => {
        const ok = x[k].length >= 3;
        const v = ok ? avgMood(x[k]) : 0;
        return <BarRow key={k} label={PHASES[k].name} value={ok ? `${decimal(v)}, ${lower(moodName(v))}` : 'yeterli kayıt yok'} rate={(v / 5) * 100} />;
      })}
      <Txt mut size={15}>Evreler takvimden tahmin edilir.</Txt>
    </ChartCard>
  );
}
function EffectCard() {
  const T = useStore((s) => s.today);
  const log = useStore((s) => s.data.log);
  const list = useMemo(() => effectsOf(log, T), [log, T]);
  if (!list.length) return null;
  const max = Math.max(1, ...list.map((x) => Math.abs(x.diff)));
  return (
    <ChartCard title="Neyle birlikte iyi ya da kötü?" text="Etkeni işaretlediğin günlerin, öteki günlerden farkı. Son 90 gün." small>
      {list.map((x) => <SideRow key={x.name} label={x.name} sub={`${x.days} gün`} share={x.diff / max} value={Math.abs(x.diff) < 0.05 ? 'fark yok' : `${x.diff > 0 ? '+' : '−'}${decimal(Math.abs(x.diff))}`} />)}
      <Txt mut size={15}>Birlikte görülenleri gösterir, nedenini kanıtlamaz.</Txt>
    </ChartCard>
  );
}
function TopCard() {
  const T = useStore((s) => s.today);
  const log = useStore((s) => s.data.log);
  const list = topFeelings(log, T);
  if (!list.length) return null;
  return (
    <ChartCard title="En sık hissettiklerin" text="Son 30 gün." small>
      <CountRows list={list} />
    </ChartCard>
  );
}
export const CountRows = ({ list }: { list: [string, number][] }) => (
  <>{list.map((x) => <BarRow key={x[0]} label={x[0]} value={`${x[1]} gün`} rate={(x[1] / list[0]![1]) * 100} />)}</>
);

export function MoodAnalysis({ show }: { show: (id: string) => boolean }) {
  const T = useStore((s) => s.today);
  const log = useStore((s) => s.data.log);
  const count = useMemo(() => moodsIn(log, T - 365, T).length, [log, T]);
  if (count < ENOUGH)
    return (
      <>
        {show('duyTak') && <MoodCalendar />}
        <ChartCard title="Biraz daha kayıt gerekiyor" text={`Beş gün ruh halini işaretlediğinde grafikler burada açılır. Şu an ${count} kayıt var.`} />
      </>
    );
  return (
    <>
      {show('duyTak') && <MoodCalendar />}
      {show('egr') && <CurveCard />}
      {show('dev') && <PhaseMood />}
      {show('etk') && <EffectCard />}
      {show('sik') && <TopCard />}
      <Txt mut size={15}>Bu ekran bir teşhis koymaz, yalnızca kendi kayıtlarını toplar.</Txt>
    </>
  );
}
