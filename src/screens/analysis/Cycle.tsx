import { useMemo, useState } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Line, Path, Rect, Text as SvgText } from 'react-native-svg';
import * as A from '../../core/actions';
import { hasShares, heatOf, MEASURES, oddness, shareByPhase, type Measure } from '../../core/analysis';
import type { Cycle, Round } from '../../core/cycle';
import { PHASE_IDS, PHASES } from '../../core/cycle';
import { fmtRange } from '../../core/date';
import { decimal } from '../../core/text';
import { edit, setView, useStore } from '../../store';
import { FONT, Button, Card, Head, LinkButton, Options, Txt } from '../../ui/base';
import { BarRow, ChartCard, hidden, Stats } from '../../ui/charts';
import { useTheme } from '../../ui/theme';
import { CheckCard, HabitCard, VersusCard } from './Insights';

/** Son döngülerin uzunluğu bir eksen üzerinde; soluk bant tahminin aralığı. */
function Strip({ c }: { c: Cycle }) {
  const t = useTheme();
  /* Unutulmuş bir regl yüzünden çok uzun görünen döngü ekseni sıkıştırmasın. */
  const list = c.rounds.filter((r) => !(r.odd && r.out)).slice(-12);
  const lens = list.map((r) => r.len);
  const lo = Math.min(...lens, Math.round(c.avg ?? 28) - 4) - 1;
  const hi = Math.max(...lens, Math.round(c.avg ?? 28) + 4) + 1;
  const W = 320;
  const X = (v: number) => 12 + ((v - lo) / (hi - lo)) * (W - 24);
  const stack = new Map<string, number>();
  const margin = c.next ? c.next.margin : 2;
  const step = hi - lo > 24 ? 10 : 5;
  const ticks = Array.from({ length: hi - lo + 1 }, (_, i) => lo + i).filter((v) => v % step === 0);
  const place = list.map((r) => {
    const key = `${r.len}`;
    const at = stack.get(key) ?? 0;
    stack.set(key, at + 1);
    return { r, at };
  });
  const tall = Math.max(1, ...stack.values());
  const H = tall * 13 + 34;
  const base = H - 22;
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={`Son ${list.length} döngünün uzunlukları: ${lens.join(', ')} gün`}>
      <Svg width="100%" height={H} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid meet">
        {c.avg !== null && <Rect x={X(c.avg - margin)} y={2} width={X(c.avg + margin) - X(c.avg - margin)} height={base - 2} rx={8} fill={t.soft} />}
        <Line x1={4} x2={W - 4} y1={base} y2={base} stroke={t.line} strokeWidth={1.5} />
        {place.map(({ r, at }, i) => {
          const x = X(r.len);
          const y = base - 9 - at * 13;
          return r.out
            ? <Path key={i} d={`M${x - 4} ${y - 4}l8 8M${x + 4} ${y - 4}l-8 8`} stroke={t.mut} strokeWidth={2} strokeLinecap="round" />
            : <Circle key={i} cx={x} cy={y} r={5} fill={t.acc} stroke={t.card} strokeWidth={1} />;
        })}
        {ticks.map((v) => <SvgText key={v} x={X(v)} y={H - 5} fontSize={12} fontFamily={FONT[400]} fill={t.mut} textAnchor="middle">{v}</SvgText>)}
      </Svg>
    </View>
  );
}
function AverageCard({ c }: { c: Cycle }) {
  const pregnant = useStore((s) => !!s.data.plan.geb);
  if (c.avg === null)
    return <ChartCard title="Bütün döngüler ortalamadan çıkarıldı" text="Ortalama için en az bir döngüyü geri kat." />;
  const near = c.used.filter((r) => Math.abs(r.len - c.avg!) <= (c.next?.margin ?? 2)).length;
  const margin = c.next?.margin ?? 2;
  return (
    <ChartCard title={`Döngülerin ortalama ${decimal(c.avg, 0)} gün sürüyor`}>
      {pregnant && <Txt mut size={16}>Hamilelikten önceki döngülerin. Bu dönem ortalamaya katılmıyor.</Txt>}
      <Stats items={[
        { value: c.min === c.max ? `${c.min}` : `${c.min}–${c.max}`, title: 'en kısa ve en uzun döngü' },
        { value: c.used.length > 1 ? `±${decimal(c.sd)}` : 'yok', title: 'gün değişkenlik' },
        { value: decimal(c.bleed, 0), title: 'gün ortalama regl' },
      ]} />
      <Strip c={c} />
      <Txt mut size={16}>
        {c.used.length >= 3
          ? `Değişkenlik, döngülerinin ortalamadan genelde ne kadar uzaklaştığını söyler. ${c.used.length} döngünün ${near} tanesi ortalamanın ${margin} gün yakınında.${pregnant ? '' : ` Bu yüzden tahminin ±${margin} gün.`}`
          : 'Üç döngü tamamlanınca tahmin buna göre yapılır.'}
      </Txt>
    </ChartCard>
  );
}
function RoundRow({ r, c, max, editing, first }: { r: Round; c: Cycle; max: number; editing: boolean; first: boolean }) {
  const t = useTheme();
  const odd = oddness(c, r.len);
  const why = r.odd === 'uzun' ? 'Çok uzun, arada yazılmamış bir regl olabilir.' : r.odd ? 'Çok kısa, ara kanama olabilir.' : odd ? `Diğerlerinden ${Math.abs(Math.round(odd))} gün ${odd > 0 ? 'uzun' : 'kısa'}.` : '';
  const note = [why, r.out ? 'Ortalamaya katılmıyor.' : odd ? 'Tahmini genişletiyor.' : ''].filter(Boolean).join(' ');
  return (
    <View style={{ gap: 6, paddingVertical: 10, borderTopWidth: first ? 0 : 1, borderTopColor: t.line }}>
      <View accessible style={{ gap: 6 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
          <Txt size={16} style={{ flex: 1 }}>{fmtRange(r.start, r.start + r.len - 1)}</Txt>
          <Txt size={16} w={600}>{r.len} gün</Txt>
        </View>
        {/* Koyu bölüm regl günleri, açık bölüm döngünün kalanı. */}
        <View style={{ height: 12, borderRadius: 6, width: `${Math.min(1, r.len / max) * 100}%`, backgroundColor: t.mid, opacity: r.out ? 0.4 : 1, overflow: 'hidden' }}>
          <View style={{ height: 12, borderRadius: 6, width: `${(r.bleed / r.len) * 100}%`, backgroundColor: t.acc }} />
        </View>
        {!!note && <Txt mut size={15}>{note}</Txt>}
      </View>
      {(editing || !!odd || !!r.odd || r.out) && (
        <LinkButton size={16} title={r.out ? 'Ortalamaya kat' : 'Ortalamadan çıkar'} id={`kat-${r.start}`} onPress={() => edit((d) => A.toggleOut(d, r.start, !!r.odd))} />
      )}
    </View>
  );
}
function PastCard({ c }: { c: Cycle }) {
  const [editing, setEditing] = useState(false);
  const [all, setAll] = useState(false);
  const list = [...c.rounds].reverse();
  const shown = all ? list : list.slice(0, 6);
  const kept = list.filter((r) => !(r.odd && r.out));
  const max = Math.max(...(kept.length ? kept : list).map((r) => r.len));
  return (
    <Card pad>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Head>Geçmiş döngüler</Head>
        <LinkButton size={16} title={editing ? 'Bitti' : 'Düzenle'} onPress={() => setEditing(!editing)} id="dongu-duzenle" />
      </View>
      <View>{shown.map((r, i) => <RoundRow key={r.start} r={r} c={c} max={max} editing={editing} first={!i} />)}</View>
      {list.length > 6 && <LinkButton title={all ? 'Son altısını göster' : `Tümünü göster (${list.length})`} onPress={() => setAll(!all)} id="dongu-tumu" />}
    </Card>
  );
}
function PhaseCard({ c }: { c: Cycle }) {
  const log = useStore((s) => s.data.log);
  const [what, setWhat] = useState<Measure>('p');
  const share = useMemo(() => shareByPhase(c, log, what), [c, log, what]);
  return (
    <ChartCard title="Evrelere göre" text="Kayıt girdiğin günlerin yüzde kaçında işaretledin?">
      <Options id="evre-olcu" label="Ne gösterilsin" radio options={MEASURES} on={(v) => v === what} onPress={setWhat} />
      {PHASE_IDS.map((k) => {
        const x = share[k];
        const pay = x.all ? Math.round((x.hit / x.all) * 100) : 0;
        return <BarRow key={k} label={PHASES[k].name} value={x.all ? `%${pay}, ${x.all} kayıt` : 'kayıt yok'} rate={pay} />;
      })}
      <Txt mut size={15}>Evreler takvimden tahmin edilir.</Txt>
    </ChartCard>
  );
}
function HeatCard() {
  const t = useTheme();
  const c = useStore((s) => s.calc.cycle);
  const data = useStore((s) => s.data);
  const heat = useMemo(() => heatOf(c, data), [c, data]);
  if (!heat) return null;
  return (
    <ChartCard title="Hangi gün ne hissettin?" text="Koyu kutu, o gün daha sık işaretledin demek.">
      {heat.rows.map((r) => {
        const say = r.peaks.length ? `en sık ${r.peaks.join(', ')}. gün` : 'belirgin gün yok';
        return (
          <View key={r.what} style={{ gap: 6 }} accessible accessibilityLabel={`${r.title}: ${say}`}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Txt size={16}>{r.title}</Txt>
              <Txt size={15} mut>{say}</Txt>
            </View>
            <View style={{ flexDirection: 'row', gap: 1.5 }}>
              {r.cells.map((v, i) => (
                <View key={i} style={{ flex: 1, height: 26, borderRadius: 3, backgroundColor: t.fill, overflow: 'hidden' }}>
                  <View style={{ flex: 1, backgroundColor: t.acc, opacity: v }} />
                </View>
              ))}
            </View>
          </View>
        );
      })}
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }} {...hidden}>
        {['1. gün', `${Math.round(heat.days / 2)}.`, `${heat.days}. gün`].map((x) => <Txt key={x} size={14} mut>{x}</Txt>)}
      </View>
    </ChartCard>
  );
}

export function CycleAnalysis({ show }: { show: (id: string) => boolean }) {
  const c = useStore((s) => s.calc.cycle);
  const log = useStore((s) => s.data.log);
  const hormone = useStore((s) => s.data.plan.ayar.hormon);
  if (!c.rounds.length)
    return (
      <>
        {show('kar') && <CheckCard c={c} />}
        <ChartCard title="Henüz tamamlanan döngü yok" text="İkinci reglini kaydettiğinde ilk döngün burada görünür. Eskileri hatırlıyorsan Takvim’den ekleyebilirsin, tahmin hemen düzelir.">
          <Button kind="soft" title="Geçmiş regl günlerini ekle" onPress={() => setView('takvim')} id="gecmis-ekle" />
        </ChartCard>
        {show('kry') && <HabitCard />}
        {show('isi') && <HeatCard />}
      </>
    );
  return (
    <>
      {show('kar') && <CheckCard c={c} />}
      {show('ort') && <AverageCard c={c} />}
      {show('krs') && <VersusCard c={c} />}
      {show('gec') && <PastCard c={c} />}
      {show('evr') && !hormone && hasShares(c, log) && <PhaseCard c={c} />}
      {show('isi') && <HeatCard />}
      {show('kry') && <HabitCard />}
      {show('nas') && (
        <ChartCard title="Tahmin nasıl yapılıyor?">
          <Txt size={16}>Son reglinin ilk gününe ortalama döngü uzunluğun ekleniyor. Aralığın genişliğini değişkenlik belirliyor. Ortalamadan çıkardığın döngüler ve leke günleri kullanılmıyor.</Txt>
          <Txt mut size={15}>Tahmindir. Korunma yöntemi ya da tıbbi tavsiye değildir. Seni endişelendiren bir değişiklikte bir sağlık uzmanına danış.</Txt>
        </ChartCard>
      )}
    </>
  );
}
