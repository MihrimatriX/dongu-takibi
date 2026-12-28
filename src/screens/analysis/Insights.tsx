import { useMemo } from 'react';
import { View } from 'react-native';
import { numReport } from '../../core/analysis';
import type { Cycle } from '../../core/cycle';
import { PHASE_IDS } from '../../core/cycle';
import type { IconName } from '../../core/icons';
import { checksOf, habitOf, symptomRows, versusLast, type Check } from '../../core/insight';
import { NUM_IDS } from '../../core/lists';
import { decimal } from '../../core/text';
import { openSheet, useStore } from '../../store';
import { Badge, Card, Head, Icon, LinkButton, line, Tap, TIGHT, Txt } from '../../ui/base';
import { ChartCard, hidden, Stats } from '../../ui/charts';
import { useTheme } from '../../ui/theme';
import { Card30, TrackerAnalysis } from './Trackers';

const FACE: Record<Check['state'], { icon: IconName; say: string }> = { iyi: { icon: 'tik', say: 'Olağan aralıkta' }, bak: { icon: 'uyari', say: 'Danışmaya değer' }, bilgi: { icon: 'bilgi', say: 'Bilgi' } };
/** Döngünün olağan aralıklarla karşılaştırması. */
export function CheckCard({ c }: { c: Cycle }) {
  const t = useTheme();
  const data = useStore((s) => s.data);
  const list = useMemo(() => checksOf(c, data), [c, data]);
  if (!list.length) return null;
  const ask = list.filter((x) => x.state === 'bak').length;
  return (
    <Card>
      <View style={{ padding: 18, paddingBottom: 8, gap: 2 }}>
        <Head>Döngü karnesi</Head>
        <Txt mut size={15}>{ask ? `${ask} başlık bir sağlık uzmanına danışmaya değer.` : 'Yazdıkların olağan aralıkta görünüyor.'}</Txt>
      </View>
      {list.map((x, i) => (
        <Tap key={x.id} onPress={() => openSheet({ kind: 'article', id: x.article })} label={`${x.title}: ${x.value}. ${FACE[x.state].say}. ${x.text}`} hint="İlgili yazıyı açar" id={`karne-${x.id}`} style={[{ flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-start', gap: 12, paddingVertical: 12, paddingHorizontal: 16 }, line(t, !i)]}>
          <Badge name={FACE[x.state].icon} size={40} danger={x.state === 'bak'} />
          <View style={{ flex: 1 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 10 }}>
              <Txt w={600} style={{ flexShrink: 1 }}>{x.title}</Txt>
              <Txt w={700} c={x.state === 'bak' ? t.danger : t.acc}>{x.value}</Txt>
            </View>
            <Txt mut size={15} line={20}>{x.text}</Txt>
          </View>
          <Icon name="sag" size={18} color={t.mut} />
        </Tap>
      ))}
      <Txt mut size={14} style={{ padding: 16, paddingTop: 8 }}>Teşhis değildir. Yalnız yazdıklarını genel aralıklarla karşılaştırır.</Txt>
    </Card>
  );
}
/** Son dört haftanın kayıt düzeni. */
export function HabitCard() {
  const t = useTheme();
  const T = useStore((s) => s.today);
  const log = useStore((s) => s.data.log);
  const h = useMemo(() => habitOf(log, T), [log, T]);
  if (!h.total) return null;
  return (
    <ChartCard title={h.streak > 1 ? `${h.streak} gündür üst üste yazıyorsun` : 'Kayıt düzenin'} text={`Son dört haftada ${h.month} gün yazdın.`}>
      <View style={{ gap: 5 }} {...hidden}>
        {[0, 1].map((r) => (
          <View key={r} style={{ flexDirection: 'row', gap: 5 }}>
            {h.days.slice(r * 14, r * 14 + 14).map((d) => <View key={d.n} style={{ flex: 1, height: 18, borderRadius: 6, backgroundColor: d.on ? t.acc : t.fill, borderWidth: d.n === T ? 2 : 0, borderColor: t.ink }} />)}
          </View>
        ))}
      </View>
      <Stats items={[{ value: String(h.total), title: 'kayıtlı gün' }, { value: String(h.best), title: 'en uzun seri' }, { value: `%${Math.round((h.month / 28) * 100)}`, title: 'son dört hafta' }]} />
      <LinkButton title="Günlüğünü aç" onPress={() => openSheet({ kind: 'journal' })} id="gunluk-analiz" />
    </ChartCard>
  );
}
/** Bu döngü ile öncekinin aynı günleri yan yana. */
export function VersusCard({ c }: { c: Cycle }) {
  const t = useTheme();
  const log = useStore((s) => s.data.log);
  const x = useMemo(() => versusLast(c, log), [c, log]);
  if (!x) return null;
  const show = (v: number, unit: string) => (unit === 'gün' ? `${v} gün` : unit === '/ 5' ? decimal(v) : `${decimal(v)} ${unit}`);
  return (
    <ChartCard title="Bu döngü ve geçen döngü" text={`İkisinin de ilk ${x.days} günü.`} small>
      {x.rows.map((r) => {
        const max = Math.max(r.now, r.then, r.unit === '/ 5' ? 5 : 1);
        return (
          <View key={r.title} accessible accessibilityLabel={`${r.title}: bu döngü ${show(r.now, r.unit)}, geçen döngü ${show(r.then, r.unit)}`} style={{ gap: 6 }}>
            <Txt size={16} w={600}>{r.title}</Txt>
            {([['Bu', r.now, t.acc], ['Geçen', r.then, t.mid]] as const).map(([name, v, color]) => (
              <View key={name} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <Txt size={14} mut style={{ width: 50 }} maxFontSizeMultiplier={1.1}>{name}</Txt>
                <View style={{ flex: 1, height: 10, borderRadius: 5, backgroundColor: t.fill, overflow: 'hidden' }}><View style={{ height: 10, borderRadius: 5, width: `${(v / max) * 100}%`, backgroundColor: color }} /></View>
                <Txt size={14} w={600} style={{ minWidth: 62, textAlign: 'right' }} maxFontSizeMultiplier={1.1}>{show(v, r.unit)}</Txt>
              </View>
            ))}
          </View>
        );
      })}
    </ChartCard>
  );
}
const SHORT = { regl: 'Regl', folik: 'Folik.', yum: 'Yum.', luteal: 'Luteal' } as const;
/** En sık belirtiler ve hangi evrede yoğunlaştıkları. */
export function SymptomCard({ c }: { c: Cycle }) {
  const t = useTheme();
  const data = useStore((s) => s.data);
  const list = useMemo(() => symptomRows(c, data), [c, data]);
  if (!list.length) return <ChartCard title="Belirtilerin" text="Belirti yazdıkça hangilerinin sıklaştığını ve hangi evrede geldiğini burada görürsün." />;
  const phased = list.some((x) => x.phases);
  const max = Math.max(0.01, ...list.flatMap((x) => (x.phases ? Object.values(x.phases) : [0])));
  return (
    <ChartCard title="Belirtilerin" text={phased ? 'Son altı ay. Koyu kutu, o evrede daha sık yazdın demek.' : 'Son altı ay.'} small>
      <View style={{ gap: 8 }}>
        {phased && (
          <View style={{ flexDirection: 'row', gap: 6 }} {...hidden}>
            <View style={{ flex: 1.7 }} />
            {PHASE_IDS.map((k) => <Txt key={k} size={12.5} mut center style={{ flex: 1 }} maxFontSizeMultiplier={1}>{SHORT[k]}</Txt>)}
          </View>
        )}
        {list.map((x) => {
          const top = x.phases && PHASE_IDS.reduce((a, b) => (x.phases![b] > x.phases![a] ? b : a));
          return (
            <Tap key={x.name} onPress={() => openSheet({ kind: 'journal', q: x.name })} label={`${x.name}: ${x.count} gün${top ? `, en çok ${SHORT[top]}` : ''}`} hint="Yazıldığı günleri açar" id={`belirti-${x.name}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <View style={{ flex: 1.7 }}>
                <Txt size={15} line={19} w={500} maxFontSizeMultiplier={TIGHT}>{x.name}</Txt>
                <Txt size={13} line={17} mut maxFontSizeMultiplier={TIGHT}>{x.count} gün</Txt>
              </View>
              {phased && PHASE_IDS.map((k) => (
                <View key={k} style={{ flex: 1, height: 34, borderRadius: 10, backgroundColor: t.fill, overflow: 'hidden' }}>
                  <View style={{ flex: 1, backgroundColor: t.acc, opacity: x.phases ? (x.phases[k] / max) * 0.95 : 0 }} />
                </View>
              ))}
            </Tap>
          );
        })}
      </View>
    </ChartCard>
  );
}
/** Uyku, su, kilo ve ısının son 30 günü. */
export function MeasureCards() {
  const T = useStore((s) => s.today);
  const log = useStore((s) => s.data.log);
  const list = useMemo(() => NUM_IDS.flatMap((k) => numReport(log, k, T) ?? []), [log, T]);
  if (!list.length) return <ChartCard title="Ölçülerin" text="Uyku, su, kilo ya da ısı yazdıkça 30 günlük grafikleri burada açılır." />;
  return <>{list.map((r) => <Card30 key={r.t.id} r={r} />)}</>;
}
/** Beden sekmesi: belirtiler, hazır ölçüler ve kişinin kendi takipleri. */
export function BodyAnalysis({ show, c }: { show: (id: string) => boolean; c: Cycle }) {
  return (
    <>
      {show('blr') && <SymptomCard c={c} />}
      {show('olg') && <MeasureCards />}
      {show('tak') && <TrackerAnalysis />}
    </>
  );
}
