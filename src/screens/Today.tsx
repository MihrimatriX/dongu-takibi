import { Fragment, useMemo, type ReactNode } from 'react';
import { View } from 'react-native';
import * as A from '../core/actions';
import { ASSUMED, comingUp, offsetText, PHASES, type Cycle, type PhaseNow } from '../core/cycle';
import { fmtDay, fmtRange, fmtWeekday, SHORT_DAYS, weekIndex } from '../core/date';
import { habitOf, quickSymptoms, sameDay } from '../core/insight';
import { moodName, ONLY_CYCLE, ONLY_PREGNANT, type CardId } from '../core/lists';
import { hasPin } from '../core/lock';
import { longLow } from '../core/mood';
import { dayIn, isPregnantDay, nextUp, TERM, trimester, weekOf, weeksText } from '../core/pregnancy';
import { hasReminders } from '../core/reminders';
import { greeting, listing } from '../core/text';
import type { Day, Pregnancy } from '../core/types';
import { canSeal } from '../platform/cipher';
import * as touch from '../platform/touch';
import { hasWidgets } from '../platform/widget';
import { edit, lockNow, openSheet, setSettings, useStore } from '../store';
import { Badge, Button, Card, Face, Head, Icon, IconButton, LinkButton, Notice, Options, ROUND, RowButton, Tap, TIGHT, Txt } from '../ui/base';
import { ChartCard, DayRows, Parts, Stats, type Stat } from '../ui/charts';
import { Growth } from '../ui/Growth';
import { hasMeasures, Measures } from '../ui/Measures';
import { Questions } from '../ui/Questions';
import { RingView } from '../ui/RingView';
import { useTheme } from '../ui/theme';
import { TipRow } from '../ui/Tips';
import { WeekStrip } from '../ui/WeekStrip';
import { EntryRow } from '../sheets/journal';
import { LowNotice } from '../sheets/day';
import { PhoneLimits } from '../sheets/reminders';
import { MedRows, TrackerRows } from '../ui/Trackers';

function Top() {
  const T = useStore((s) => s.today);
  const name = useStore((s) => s.data.plan.ayar.ad);
  const hour = useStore((s) => s.hour);
  const pin = useStore((s) => hasPin(s.lock) && !s.demo);
  const t = useTheme();
  const log = useStore((s) => s.data.log);
  const streak = useMemo(() => habitOf(log, T).streak, [log, T]);
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 10 }}>
      <View style={{ flex: 1 }}>
        {!!name && <Txt w={500}>{greeting(hour)} {name}</Txt>}
        <Txt size={32} line={38} w={700} accessibilityRole="header">{fmtDay(T)}</Txt>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8, minHeight: 32 }}>
          <Txt mut>{fmtWeekday(T)}</Txt>
          {streak > 2 && (
            <View accessible accessibilityLabel={`${streak} gündür üst üste yazıyorsun`} style={{ flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 28, borderRadius: 14, paddingHorizontal: 10, backgroundColor: t.card }}>
              <Icon name="alev" size={16} color={t.acc} />
              <Txt size={14} w={600} c={t.acc} maxFontSizeMultiplier={TIGHT}>{streak} gün</Txt>
            </View>
          )}
        </View>
      </View>
      <IconButton name={t.dark ? 'gunes' : 'hilal'} label={t.dark ? 'Aydınlık temaya geç' : 'Karanlık temaya geç'} style={{ backgroundColor: t.card }} onPress={() => setSettings({ tema: t.dark ? 'acik' : 'koyu' })} id="tema-gec" />
      {pin && <IconButton name="kilit" label="Şimdi kilitle" style={{ backgroundColor: t.card }} onPress={lockNow} id="kilitle" />}
    </View>
  );
}
const Middle = ({ big, words, lead, small }: { big: string; words?: boolean; lead: string; small?: string }) => {
  const t = useTheme();
  return (
    <>
      <Txt size={words ? 31 : 58} line={words ? 38 : 64} w={700} c={t.acc} center maxFontSizeMultiplier={1.1} adjustsFontSizeToFit numberOfLines={1}>{big}</Txt>
      {!!lead && <Txt size={18} w={600} center maxFontSizeMultiplier={TIGHT}>{lead}</Txt>}
      {!!small && <Txt size={15} mut center maxFontSizeMultiplier={TIGHT}>{small}</Txt>}
    </>
  );
};
function Hero({ children }: { children: ReactNode }) {
  const t = useTheme();
  return <View style={{ backgroundColor: t.soft, borderRadius: 24, padding: 18, gap: 14 }}>{children}</View>;
}

/** Döngünün kısa özeti; bilinmeyen sayı gösterilmez. */
function glance(c: Cycle): Stat[] {
  if (!c.next || !c.last) return [];
  const known = c.rounds.length > 0 || c.T > c.last.end + 1;
  return [
    { value: `${c.next.len} gün`, title: 'döngü süresi' },
    ...(known ? [{ value: `${Math.max(1, Math.round(c.bleed))} gün`, title: 'regl süresi' }] : []),
    { value: `±${c.next.margin} gün`, title: 'tahmin payı' },
  ];
}
/** İçinde bulunulan evre, kaçıncı günü olduğu ve dört evrenin şeridi. */
function PhaseBox({ p, T }: { p: PhaseNow; T: Day }) {
  const t = useTheme();
  const x = PHASES[p.id];
  const s = p.spans[p.i]!;
  const inside = T >= s.from && T <= s.to;
  const sub = inside ? `${x.when}, ${s.to - s.from + 1} günün ${T - s.from + 1}. günü` : x.when;
  return (
    <Tap onPress={() => openSheet({ kind: 'phase' })} label={`${x.name}, ${sub}`} hint="Bu evreyi anlatır" id="evre" style={{ borderRadius: ROUND.box, backgroundColor: t.card, padding: 14, gap: 12 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Badge name={x.icon} size={42} />
        <View style={{ flex: 1 }}>
          <Txt w={600}>{x.name}</Txt>
          <Txt size={15} mut>{sub}</Txt>
        </View>
        <Icon name="sag" size={20} color={t.mut} />
      </View>
      <Parts tall={8} parts={p.spans.map((e, i) => ({ size: e.to - e.from + 1, soft: i < p.i, done: i < p.i ? 1 : i > p.i ? 0 : Math.max(0, Math.min(1, (T - e.from + 1) / (e.to - e.from + 1))) }))} />
    </Tap>
  );
}

function CycleHero() {
  const calc = useStore((s) => s.calc);
  const { cycle: c, summary: s, T, data } = calc;
  const strip = !data.plan.ayar.kapali.includes('serit');
  const phase = data.plan.ayar.kapali.includes('evre') ? null : calc.phase();
  const fertile = calc.fertile().ranges.find((r) => r[1] >= T);
  if (!c.last && !c.waiting)
    return (
      <Hero>
        <Top />
        <Txt>Son reglini yazınca halka ve tahmin burada açılır.</Txt>
        <Button title="Son reglimi yaz" onPress={() => openSheet({ kind: 'first' })} id="ilk-regl" />
      </Hero>
    );
  const dayText = c.waiting || c.bleeding || !c.next ? '' : `döngünün ${c.day}. günü`;
  return (
    <Hero>
      <Top />
      {strip && <WeekStrip />}
      <RingView ring={calc.ring()} label={`${c.waiting ? '' : `Döngünün ${c.day}. günü. `}${s.big} ${s.unit}. ${s.note}`}>
        <Middle big={s.big} words={s.words} lead={s.unit} small={dayText} />
      </RingView>
      <View style={{ gap: 4 }}>
        <Txt center w={600}>{s.note}</Txt>
        {c.next?.rough && <Txt center mut size={15}>{c.next.guess ? `Kaba tahmin, ${ASSUMED} günlük döngü varsayıldı.` : data.plan.tipik ? 'Kaba tahmin, söylediğin süreye göre.' : `Kaba tahmin, ${c.used.length} döngüne göre.`} Üç döngüde netleşir.</Txt>}
        {!c.waiting && (!c.next || c.next.guess) && <LinkButton title="Genelde kaç gün sürdüğünü yaz" onPress={() => openSheet({ kind: 'length' })} id="sure-yaz" style={{ alignSelf: 'center' }} />}
        {c.waiting && !!data.plan.gebs.length && <LinkButton title="Takvimin bittiği günü düzelt" onPress={() => openSheet({ kind: 'pregnancyEnd' })} id="bitis-duzelt" style={{ alignSelf: 'center' }} />}
        {!!fertile && <Txt center mut size={15}>Doğurgan günler: {fmtRange(fertile[0], fertile[1])}</Txt>}
      </View>
      {!c.bleeding && (
        <Button title="Regl bugün başladı" id="basladi" onPress={() => { touch.done(); edit((d, n) => A.startPeriod(d, n), { say: 'Regl bugün başladı', undo: true }); }} />
      )}
      {!!c.next && <Stats on="card" items={glance(c)} />}
      {phase && <PhaseBox p={phase} T={T} />}
      {!c.waiting && !!c.next && <Txt center mut size={15}>Bu bir tahmindir. Korunma yöntemi ya da tıbbi tavsiye değildir.</Txt>}
    </Hero>
  );
}
function PregnancyHero({ g }: { g: Pregnancy }) {
  const calc = useStore((s) => s.calc);
  const T = calc.T;
  const day = dayIn(g, T);
  const week = weekOf(g, T);
  const left = g.dt - T;
  const tri = `${trimester(week)}. trimester`;
  return (
    <Hero>
      <Top />
      <RingView ring={calc.ring()} label={`Hamileliğin ${weeksText(day)}, ${tri}`}>
        <Middle big={String(week)} lead={`hafta${day % 7 ? ` ${day % 7} gün` : ''}`} small={tri} />
      </RingView>
      <View style={{ gap: 4 }}>
        <Txt center w={600}>Tahmini doğum: {fmtDay(g.dt)}</Txt>
        <Txt center mut size={15}>{left > 0 ? '' : left ? `${-left} gün geçti. ` : 'Tahmini gün bugün. '}Doğum genelde 37 ile 42. haftalar arasında olur.</Txt>
      </View>
      {left > 0 && <Stats on="card" items={[{ value: `${left} gün`, title: 'kalan süre' }, { value: `%${Math.round((day / TERM) * 100)}`, title: 'geride kalan' }]} />}
      {left < -13 && <Notice>42. hafta geçti. Doktorunla görüşmediysen bugün ara.</Notice>}
      <Txt center mut size={15}>Bu bir tahmindir, doktorunun verdiği tarih daha kesindir. Tıbbi tavsiye değildir.</Txt>
    </Hero>
  );
}

const CARDS: Record<CardId, () => ReactNode> = {
  hafta: () => <WeekCard />, sira: () => <NextCard />, yakin: () => <ComingCard />, ilac: () => <MedCard />, nasil: () => <HowCard />, takip: () => <TrackCard />,
  oneri: () => <TipRow />, olcu: () => <MeasureCard />, gecen: () => <SameDayCard />,
};
function WeekCard() {
  const g = useStore((s) => s.data.plan.geb);
  const T = useStore((s) => s.today);
  if (!g) return null;
  const week = weekOf(g, T);
  return (
    <ChartCard title="Bebek bu haftalarda">
      <Growth week={week} />
      <LinkButton title="Haftalara göz at" onPress={() => openSheet({ kind: 'week', w: Math.max(1, Math.min(42, week)) })} id="haftalar" />
    </ChartCard>
  );
}
function NextCard() {
  const g = useStore((s) => s.data.plan.geb);
  const T = useStore((s) => s.today);
  if (!g) return null;
  const list = nextUp(g, T, 3);
  return (
    <ChartCard title="Sıradakiler">
        {list.length ? <DayRows rows={list.map((x, i) => ({ key: `${x.n}-${i}`, ...x }))} /> : <Txt mut>Yaklaşan kontrol ya da randevu yok.</Txt>}
        <LinkButton title="Kontroller ve randevular" onPress={() => openSheet({ kind: 'checkups' })} id="kontroller" />
    </ChartCard>
  );
}
function ComingCard() {
  const calc = useStore((s) => s.calc);
  const list = comingUp(calc.patterns(), calc.T);
  if (!list.length) return null;
  return (
    <ChartCard title="Önümüzdeki günler" text="Önceki döngülerinde aynı günlerde tekrar edenler.">
      <DayRows rows={list.map((x) => ({ key: String(x.n), when: fmtDay(x.n), date: x.n, name: listing(x.names), sub: offsetText(x.offset) }))} />
    </ChartCard>
  );
}
function MedCard() {
  const T = useStore((s) => s.today);
  const all = useStore((s) => s.data.plan.ilac.length);
  const done = useStore((s) => s.data.plan.ilac.filter((m) => s.data.log[T]?.t?.includes(m.id)).length);
  if (!all) return null;
  return <ChartCard title="İlaç ve vitaminler" text={done === all ? 'Bugünküler tamam.' : `Bugün alınan: ${done} / ${all}`} small><MedRows n={T} /></ChartCard>;
}
function TrackCard() {
  const T = useStore((s) => s.today);
  const some = useStore((s) => s.data.plan.takip.length > 0);
  return some ? <ChartCard title="Kendi takiplerin"><TrackerRows n={T} /></ChartCard> : null;
}
function MeasureCard() {
  const T = useStore((s) => s.today);
  const some = useStore((s) => hasMeasures(s.data.plan.ayar.kapali));
  return some ? <ChartCard title="Günün ölçüleri" text="Artıya bas ya da sayıya dokunup yaz." small><Measures n={T} /></ChartCard> : null;
}
/** Önceki döngülerin aynı gününde yazdıkları. */
function SameDayCard() {
  const calc = useStore((s) => s.calc);
  const list = useMemo(() => sameDay(calc.cycle, calc.data.log), [calc]);
  if (!list.length) return null;
  return (
    <ChartCard title="Önceki döngülerinde bugün" text={`Döngünün ${calc.cycle.day}. gününde yazdıkların.`} small>
      <View>{list.map((x, i) => <EntryRow key={x.n} x={x} first={!i} onPress={() => openSheet({ kind: 'day', n: x.n })} />)}</View>
    </ChartCard>
  );
}
/** En sık yazılan belirtiler, tek dokunuşla. */
function QuickSymptoms() {
  const T = useStore((s) => s.today);
  const data = useStore((s) => s.data);
  const list = data.plan[data.plan.geb && isPregnantDay(data.plan, T) ? 'belG' : 'bel'];
  /* Dokundukça sıra değişip parmağın altından kaymasın: gün başındaki sıra durur. */
  const names = useMemo(() => quickSymptoms(data, list, T), [T, list]);
  const marked = data.log[T]?.x;
  if (!names.length) return null;
  const more = (marked ?? []).filter((x) => !names.includes(x));
  return (
    <View style={{ gap: 8 }}>
      <Txt w={600} accessibilityRole="header">Belirtiler</Txt>
      <Options id="hizli" label="Belirtiler" options={[...names, ...more].map((x) => [x, x] as const)} on={(x) => !!marked?.includes(x)} onPress={(x) => { touch.tap(); edit((d, n) => A.toggleMany(d, n, 'x', x)); }} />
    </View>
  );
}
/** Son yedi günün ruh hali, bugün en sağda. */
function LastWeek() {
  const t = useTheme();
  const T = useStore((s) => s.today);
  const log = useStore((s) => s.data.log);
  const days = Array.from({ length: 7 }, (_, i) => T - 6 + i);
  if (days.filter((n) => log[n]?.m).length < 2) return null;
  return (
    <View style={{ gap: 8 }}>
      <Txt w={600} accessibilityRole="header">Son yedi gün</Txt>
      <View accessible accessibilityLabel={`Son yedi günün ruh hali: ${days.map((n) => `${fmtWeekday(n)} ${log[n]?.m ? moodName(log[n]!.m!) : 'kayıt yok'}`).join(', ')}`} style={{ flexDirection: 'row', borderRadius: ROUND.field, backgroundColor: t.fill, paddingVertical: 10, paddingHorizontal: 4 }}>
        {days.map((n) => {
          const m = log[n]?.m;
          return (
            <View key={n} style={{ flex: 1, alignItems: 'center', gap: 5 }}>
              {m ? <Face m={m} size={28} /> : <View style={{ width: 28, height: 28, borderRadius: 14, borderWidth: 1.5, borderStyle: 'dashed', borderColor: t.ring }} />}
              <Txt size={13} line={16} w={n === T ? 700 : 400} c={n === T ? t.acc : t.mut} maxFontSizeMultiplier={TIGHT}>{SHORT_DAYS[weekIndex(n)]}</Txt>
            </View>
          );
        })}
      </View>
    </View>
  );
}
function HowCard() {
  const T = useStore((s) => s.today);
  const log = useStore((s) => s.data.log);
  const asksMood = useStore((s) => !s.data.plan.ayar.kapali.includes('m'));
  const g = log[T];
  return (
    <ChartCard title="Bugün nasılsın?" text="Dokunduğun an kaydedilir. İkinci dokunuş geri alır." small>
      {asksMood && longLow(log, T) && (
        <LowNotice />
      )}
      <Questions n={T} brief />
      <QuickSymptoms />
      {asksMood && <LastWeek />}
      <Button kind="soft" title={g?.n ? 'Notun ve bütün belirtiler' : 'Bütün belirtiler, akıntı ve not'} onPress={() => openSheet({ kind: 'day', n: T })} id="fazla" />
    </ChartCard>
  );
}
/** Açık bir hatırlatma var ama telefon izin vermiyorsa burada söylenir; yoksa neden gelmediği anlaşılmaz. */
function SilentCard() {
  const on = useStore((s) => !s.demo && hasReminders(s.data.plan));
  return <PhoneLimits on={on} brief />;
}
/** Otomatik yedek sessizce durmasın. */
function BackupCard() {
  const failed = useStore((s) => !s.demo && !!s.auto?.hata);
  if (!failed) return null;
  return (
    <Notice title="Otomatik yedek alınamadı.">
      <Txt>Klasör silinmiş, taşınmış ya da dolmuş olabilir.</Txt>
      <LinkButton title="Düzelt" onPress={() => openSheet({ kind: 'auto' })} id="oto-uyari" />
    </Notice>
  );
}
/** İlk açılıştan sonra bir kez çıkan öneriler. */
function SetupCard() {
  const show = useStore((s) => !s.data.plan.ayar.kurulum && !s.demo);
  const pin = useStore((s) => hasPin(s.lock));
  const auto = useStore((s) => !!s.auto);
  if (!show) return null;
  return (
    <Card>
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingLeft: 16, paddingRight: 6, paddingTop: 6 }}>
        <Head style={{ flex: 1 }}>Kendine göre ayarla</Head>
        <IconButton name="kapat" label="Bu kartı kaldır" onPress={() => setSettings({ kurulum: true })} id="kurulum-kapat" />
      </View>
      <RowButton icon="zil" first title="Hatırlatıcıları seç" sub="Regl yaklaşınca, ilaç saatinde ya da akşamları" onPress={() => openSheet({ kind: 'reminders' })} id="kurulum-hatirlat" />
      {!pin && <RowButton icon="kilit" title="Şifreyle kilitle" sub="Uygulamayı yalnız sen aç" onPress={() => openSheet({ kind: 'pin', step: 'new' })} id="kurulum-kilit" />}
      {canSeal && !auto && <RowButton icon="dongu" title="Otomatik yedek aç" sub="Uygulama silinse de kayıtların kalsın" onPress={() => openSheet({ kind: 'auto' })} id="kurulum-oto" />}
      {hasWidgets() && <RowButton icon="kutular" title="Ana ekrana widget ekle" sub="Uygulamayı açmadan gör ve işaretle" onPress={() => openSheet({ kind: 'widgets' })} id="kurulum-widget" />}
    </Card>
  );
}

export function Today() {
  const g = useStore((s) => s.data.plan.geb);
  const order = useStore((s) => s.data.plan.ayar.sira);
  const off = useStore((s) => s.data.plan.ayar.kapali);
  const wrong = g ? ONLY_CYCLE : ONLY_PREGNANT;
  return (
    <>
      {g ? <PregnancyHero g={g} /> : <CycleHero />}
      {/* Uyarı işaretleri gizlenemez. */}
      {g && <Card><RowButton icon="uyari" danger first title="Hangi durumda hemen aramalıyım?" onPress={() => openSheet({ kind: 'dangers' })} id="tehlike" /></Card>}
      <SilentCard />
      <BackupCard />
      <SetupCard />
      {order.filter((k) => !off.includes(k) && !wrong.includes(k)).map((k) => <Fragment key={k}>{CARDS[k as CardId]?.()}</Fragment>)}
    </>
  );
}
