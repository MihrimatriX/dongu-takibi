import { Fragment, type ReactNode } from 'react';
import { View } from 'react-native';
import * as A from '../core/actions';
import { comingUp, offsetText, PHASES } from '../core/cycle';
import { fmtDay, fmtRange, fmtWeekday } from '../core/date';
import { ONLY_CYCLE, ONLY_PREGNANT, type CardId } from '../core/lists';
import { hasPin } from '../core/lock';
import { longLow } from '../core/mood';
import { dayIn, nextUp, trimester, weekOf, weeksText } from '../core/pregnancy';
import { hasReminders } from '../core/reminders';
import { greeting, listing } from '../core/text';
import type { Pregnancy } from '../core/types';
import * as touch from '../platform/touch';
import { hasWidgets } from '../platform/widget';
import { edit, lockNow, openSheet, setSettings, useStore } from '../store';
import { Button, Card, Head, Icon, IconButton, LinkButton, Notice, RowButton, Tap, TIGHT, Txt } from '../ui/base';
import { ChartCard } from '../ui/charts';
import { Growth } from '../ui/Growth';
import { Questions } from '../ui/Questions';
import { RingView } from '../ui/RingView';
import { useTheme } from '../ui/theme';
import { LowNotice } from '../sheets/day';
import { PhoneLimits } from '../sheets/reminders';
import { MedRows, TrackerRows } from '../ui/Trackers';

function Top() {
  const T = useStore((s) => s.today);
  const name = useStore((s) => s.data.plan.ayar.ad);
  const hour = useStore((s) => s.hour);
  const pin = useStore((s) => hasPin(s.lock) && !s.demo);
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
      <View style={{ flex: 1 }}>
        {!!name && <Txt w={500}>{greeting(hour)} {name}</Txt>}
        <Txt size={32} line={38} w={700} accessibilityRole="header">{fmtDay(T)}</Txt>
        <Txt mut>{fmtWeekday(T)}</Txt>
      </View>
      {pin && <IconButton name="kilit" label="Şimdi kilitle" fill onPress={lockNow} id="kilitle" />}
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

function CycleHero() {
  const t = useTheme();
  const calc = useStore((s) => s.calc);
  const { cycle: c, summary: s, T, data } = calc;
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
      <RingView ring={calc.ring()} label={`${c.waiting ? '' : `Döngünün ${c.day}. günü. `}${s.big} ${s.unit}. ${s.note}`}>
        <Middle big={s.big} words={s.words} lead={s.unit} small={dayText} />
      </RingView>
      <View style={{ gap: 4 }}>
        <Txt center w={600}>{s.note}</Txt>
        {!c.next && !c.waiting && <LinkButton title="Genelde kaç gün sürdüğünü yaz" onPress={() => openSheet({ kind: 'length' })} id="sure-yaz" style={{ alignSelf: 'center' }} />}
        {c.waiting && !!data.plan.gebs.length && <LinkButton title="Takvimin bittiği günü düzelt" onPress={() => openSheet({ kind: 'pregnancyEnd' })} id="bitis-duzelt" style={{ alignSelf: 'center' }} />}
        {!!fertile && <Txt center mut size={15}>Doğurgan günler: {fmtRange(fertile[0], fertile[1])}</Txt>}
      </View>
      {phase && (
        <Tap onPress={() => openSheet({ kind: 'phase' })} label={`${PHASES[phase.id].name}, ${PHASES[phase.id].when}`} hint="Bu evreyi anlatır" id="evre" style={{ alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 22, backgroundColor: t.card, paddingLeft: 16, paddingRight: 10, paddingVertical: 6 }}>
          <Txt size={16} w={600}>{PHASES[phase.id].name}</Txt>
          <Txt size={15} mut style={{ flexShrink: 1 }}>{PHASES[phase.id].when}</Txt>
          <Icon name="sag" size={18} color={t.mut} />
        </Tap>
      )}
      {!c.waiting && !!c.next && <Txt center mut size={15}>Bu bir tahmindir. Korunma yöntemi ya da tıbbi tavsiye değildir.</Txt>}
      {!c.bleeding && (
        <Button title="Regl bugün başladı" id="basladi" onPress={() => { touch.done(); edit((d, n) => A.startPeriod(d, n), { say: 'Regl bugün başladı', undo: true }); }} />
      )}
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
        <Txt center mut size={15}>{left > 0 ? `${left} gün kaldı.` : left ? `${-left} gün geçti.` : 'Tahmini gün bugün.'} Doğum genelde 37 ile 42. haftalar arasında olur.</Txt>
      </View>
      {left < -13 && <Notice>42. hafta geçti. Doktorunla görüşmediysen bugün ara.</Notice>}
      <Txt center mut size={15}>Bu bir tahmindir, doktorunun verdiği tarih daha kesindir. Tıbbi tavsiye değildir.</Txt>
    </Hero>
  );
}

/** Solda gün, sağda olacak şey. */
export function DayRows({ rows }: { rows: { key: string; when: string; name: string; sub: string }[] }) {
  const t = useTheme();
  return (
    <View>
      {rows.map((r, i) => (
        <View key={r.key} accessible style={{ flexDirection: 'row', gap: 12, paddingVertical: 10, borderTopWidth: i ? 1 : 0, borderTopColor: t.line }}>
          <Txt w={600} c={t.acc} style={{ width: 92 }}>{r.when}</Txt>
          <View style={{ flex: 1 }}>
            <Txt w={600}>{r.name}</Txt>
            <Txt mut size={15}>{r.sub}</Txt>
          </View>
        </View>
      ))}
    </View>
  );
}

const CARDS: Record<CardId, () => ReactNode> = {
  hafta: () => <WeekCard />, sira: () => <NextCard />, yakin: () => <ComingCard />, ilac: () => <MedCard />, nasil: () => <HowCard />, takip: () => <TrackCard />,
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
      <DayRows rows={list.map((x) => ({ key: String(x.n), when: fmtDay(x.n), name: listing(x.names), sub: offsetText(x.offset) }))} />
    </ChartCard>
  );
}
function MedCard() {
  const T = useStore((s) => s.today);
  const some = useStore((s) => s.data.plan.ilac.length > 0);
  return some ? <Card pad><MedRows n={T} /></Card> : null;
}
function TrackCard() {
  const T = useStore((s) => s.today);
  const some = useStore((s) => s.data.plan.takip.length > 0);
  return some ? <ChartCard title="Kendi takiplerin"><TrackerRows n={T} /></ChartCard> : null;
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
      <Questions n={T} />
      <LinkButton title={g?.x?.length || g?.n ? 'Belirti ve notu gör' : 'Belirti ya da not ekle'} onPress={() => openSheet({ kind: 'day', n: T })} id="fazla" />
    </ChartCard>
  );
}
/** Açık bir hatırlatma var ama telefon izin vermiyorsa burada söylenir; yoksa neden gelmediği anlaşılmaz. */
function SilentCard() {
  const on = useStore((s) => !s.demo && hasReminders(s.data.plan));
  return <PhoneLimits on={on} brief />;
}
/** İlk açılıştan sonra bir kez çıkan öneriler. */
function SetupCard() {
  const show = useStore((s) => !s.data.plan.ayar.kurulum && !s.demo);
  const pin = useStore((s) => hasPin(s.lock));
  if (!show) return null;
  return (
    <Card>
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingLeft: 16, paddingRight: 6, paddingTop: 6 }}>
        <Head style={{ flex: 1 }}>Kendine göre ayarla</Head>
        <IconButton name="kapat" label="Bu kartı kaldır" onPress={() => setSettings({ kurulum: true })} id="kurulum-kapat" />
      </View>
      <RowButton first title="Hatırlatıcıları seç" sub="Regl yaklaşınca, ilaç saatinde ya da akşamları" onPress={() => openSheet({ kind: 'reminders' })} id="kurulum-hatirlat" />
      {!pin && <RowButton title="Şifreyle kilitle" sub="Uygulamayı yalnız sen aç" onPress={() => openSheet({ kind: 'pin', step: 'new' })} id="kurulum-kilit" />}
      {hasWidgets() && <RowButton title="Ana ekrana widget ekle" onPress={() => openSheet({ kind: 'widgets' })} id="kurulum-widget" />}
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
      {g && <Card><RowButton first title="Hangi durumda hemen aramalıyım?" onPress={() => openSheet({ kind: 'dangers' })} id="tehlike" /></Card>}
      <SilentCard />
      <SetupCard />
      {order.filter((k) => !off.includes(k) && !wrong.includes(k)).map((k) => <Fragment key={k}>{CARDS[k as CardId]?.()}</Fragment>)}
    </>
  );
}
