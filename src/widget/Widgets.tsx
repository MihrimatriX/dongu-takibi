import type { ReactElement } from 'react';
import { FlexWidget, OverlapWidget, SvgWidget, TextWidget } from 'react-native-android-widget';
import type { Calc } from '../core/calc';
import { SHORT_DAYS } from '../core/date';
import { faceXml } from '../core/face';
import { iconXml } from '../core/icons';
import { MOOD } from '../core/lists';
import { ringSvg } from '../core/ring';
import { widgetMeds, widgetMonth, widgetMood, widgetRing, widgetWeek, type DayMark, type WidgetDay, type WidgetMed } from '../core/widget';
import type { Theme } from '../ui/palette';
import { Box, Message, opens, REGULAR, Rows, SHARP, STRONG, Title, type Size } from './parts';

type Props = { c: Calc; t: Theme; size: Size };
const clamp = (x: number, min: number, max: number) => Math.max(min, Math.min(max, Math.round(x)));

/** Döngü ya da hamilelik halkası, ortasında kalan gün. */
export function RingWidget({ c, t, size }: Props): ReactElement {
  const x = widgetRing(c);
  const side = clamp(Math.min(size.width, size.height) - 16, 60, 320);
  const big = x.words ? side * 0.14 : side * (x.big.length > 2 ? 0.2 : 0.26);
  return (
    <Box t={t} to="bugun" label={`${x.big} ${x.small}`.trim()} style={{ justifyContent: 'center', alignItems: 'center' }}>
      <OverlapWidget style={{ width: side, height: side }}>
        <SvgWidget svg={ringSvg(c.ring(), t, side * SHARP)} style={{ width: side, height: side }} />
        <FlexWidget style={{ width: side, height: side, justifyContent: 'center', alignItems: 'center' }}>
          <TextWidget text={x.big} maxLines={1} allowFontScaling={false} style={{ fontSize: Math.round(big), fontFamily: STRONG, color: t.ink }} />
          {!!x.small && <TextWidget text={x.small} maxLines={1} allowFontScaling={false} style={{ fontSize: clamp(side * 0.09, 10, 18), fontFamily: REGULAR, color: t.mut }} />}
        </FlexWidget>
      </OverlapWidget>
    </Box>
  );
}

const MARK: Record<Exclude<DayMark, ''>, string> = { regl: 'regl', olur: 'beklenen', belki: 'olabilir', randevu: 'randevu' };
function look(t: Theme, d: WidgetDay) {
  const box = {
    '': {}, regl: { backgroundColor: t.acc }, belki: { backgroundColor: t.soft },
    olur: { backgroundColor: t.soft, borderWidth: 1.5, borderColor: t.acc }, randevu: { borderWidth: 1.5, borderColor: t.acc },
  }[d.mark];
  return { box: { ...box, ...(d.today && !d.mark ? { borderWidth: 1.5, borderColor: t.ink } : {}) }, color: d.mark === 'regl' ? t.on : t.ink };
}
const Day = ({ d, t, w, h }: { d: WidgetDay; t: Theme; w: number; h: number }) => {
  const { box, color } = look(t, d);
  return (
    <FlexWidget style={{ width: w, height: h, borderRadius: Math.round(Math.min(w, h) / 2), justifyContent: 'center', alignItems: 'center', ...box }}>
      <TextWidget text={String(d.d)} maxLines={1} allowFontScaling={false} style={{ fontSize: clamp(h * 0.44, 10, 17), fontFamily: d.today || d.mark ? STRONG : REGULAR, color }} />
    </FlexWidget>
  );
};
const said = (days: WidgetDay[], hidden: boolean) =>
  hidden ? '' : days.filter((d) => d.mark).map((d) => `${d.d} ${MARK[d.mark as 'regl']}`).join(', ');

/** Önümüzdeki yedi gün. */
export function WeekWidget({ c, t, size }: Props): ReactElement {
  const x = widgetWeek(c);
  const title = x.title || 'Önümüzdeki 7 gün';
  const step = Math.floor((size.width - 24) / 7);
  const roomy = size.height >= 92;
  const dot = clamp(Math.min(step - 4, size.height - (roomy ? 66 : 34)), 20, 44);
  return (
    <Box t={t} to="takvim" label={[title, said(x.days, !x.title)].filter(Boolean).join(': ')} style={{ padding: 12, justifyContent: 'center', alignItems: 'center' }}>
      {roomy && <FlexWidget style={{ width: 'match_parent', paddingHorizontal: 4, paddingBottom: 6 }}><Title t={t} text={title} /></FlexWidget>}
      <FlexWidget style={{ flexDirection: 'row' }}>
        {x.days.map((d) => (
          <FlexWidget key={d.n} style={{ width: step, alignItems: 'center' }}>
            <TextWidget text={d.name} maxLines={1} allowFontScaling={false} style={{ fontSize: 12, fontFamily: d.today ? STRONG : REGULAR, color: d.today ? t.ink : t.mut }} />
            <Day d={d} t={t} w={dot} h={dot} />
          </FlexWidget>
        ))}
      </FlexWidget>
    </Box>
  );
}

/** Bu ayın takvimi. */
export function MonthWidget({ c, t, size }: Props): ReactElement {
  const x = widgetMonth(c);
  const w = Math.floor((size.width - 24) / 7);
  const h = Math.max(14, Math.floor((size.height - 24 - 46) / x.weeks.length));
  const cell = Math.min(w, Math.round(h * 1.7));
  const dot = Math.min(cell, h) - 3;
  const hidden = c.data.plan.ayar.wgizli;
  return (
    <Box t={t} to="takvim" label={[x.title, said(x.weeks.flat().filter((d) => !!d), hidden)].filter(Boolean).join(': ')} style={{ padding: 12, alignItems: 'center' }}>
      <FlexWidget style={{ width: 'match_parent', height: 28, paddingHorizontal: 4 }}><Title t={t} text={x.title} /></FlexWidget>
      <FlexWidget style={{ flexDirection: 'row', height: 18 }}>
        {SHORT_DAYS.map((g) => (
          <FlexWidget key={g} style={{ width: cell, alignItems: 'center' }}>
            <TextWidget text={g} maxLines={1} allowFontScaling={false} style={{ fontSize: 11, fontFamily: REGULAR, color: t.mut }} />
          </FlexWidget>
        ))}
      </FlexWidget>
      {x.weeks.map((week, i) => (
        <FlexWidget key={i} style={{ flexDirection: 'row' }}>
          {week.map((d, k) => (
            <FlexWidget key={k} style={{ width: cell, height: h, justifyContent: 'center', alignItems: 'center' }}>
              {d ? <Day d={d} t={t} w={dot} h={dot} /> : null}
            </FlexWidget>
          ))}
        </FlexWidget>
      ))}
    </Box>
  );
}

const ROW = 50;
const MedRow = ({ m, t }: { m: WidgetMed; t: Theme }) => (
  <FlexWidget style={{ width: 'match_parent', height: ROW, flexDirection: 'row', alignItems: 'center', paddingLeft: 16, paddingRight: 8 }}>
    <FlexWidget {...opens('ilac')} style={{ flex: 1, height: 48, justifyContent: 'center' }}>
      <TextWidget text={m.ad} maxLines={1} truncate="END" style={{ fontSize: 16, fontFamily: REGULAR, color: m.taken ? t.mut : t.ink }} />
      <TextWidget text={m.saat} maxLines={1} style={{ fontSize: 12, fontFamily: REGULAR, color: t.mut }} />
    </FlexWidget>
    <FlexWidget clickAction="ALDIM" clickActionData={{ id: m.id }} accessibilityLabel={`${m.ad}, ${m.saat}: ${m.taken ? 'tamam' : 'işaretle'}`} style={{ width: 72, height: 48, justifyContent: 'center', alignItems: 'center' }}>
      <FlexWidget style={{ width: 64, height: 34, borderRadius: 17, justifyContent: 'center', alignItems: 'center', backgroundColor: m.taken ? t.acc : t.card, borderWidth: 1, borderColor: m.taken ? t.acc : t.ring }}>
        {m.taken
          ? <SvgWidget svg={iconXml('tik', t.on)} style={{ width: 20, height: 20 }} />
          : <TextWidget text="Tamam" maxLines={1} allowFontScaling={false} style={{ fontSize: 13, fontFamily: STRONG, color: t.acc }} />}
      </FlexWidget>
    </FlexWidget>
  </FlexWidget>
);
/** Günün ilaç ve vitaminleri. Yazıya dokununca uygulama açılır, düğme oradan işaretler. */
export function MedsWidget({ c, t, size }: Props): ReactElement {
  const x = widgetMeds(c);
  if (!x.list.length) return <Message t={t} to="ilac" text="Uygulamada bir hatırlatma ekleyince burada görünür." />;
  return (
    <FlexWidget style={{ width: 'match_parent', height: 'match_parent', flexDirection: 'column', backgroundColor: t.card, borderRadius: 22, paddingTop: 12, paddingBottom: 6 }}>
      <FlexWidget {...opens('ilac')} style={{ width: 'match_parent', flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingBottom: 4 }}>
        <FlexWidget style={{ flex: 1 }}><Title t={t} text="Bugün" /></FlexWidget>
        <TextWidget text={x.left ? `${x.left} kaldı` : 'Hepsi tamam'} maxLines={1} style={{ fontSize: 13, fontFamily: REGULAR, color: t.mut }} />
      </FlexWidget>
      <Rows row={ROW} head={46} height={size.height}>{x.list.map((m) => <MedRow key={m.id} m={m} t={t} />)}</Rows>
    </FlexWidget>
  );
}

/** Beş yüz; dokunulan bugüne yazılır, aynısına ikinci dokunuş siler. */
export function MoodWidget({ c, t, size }: Props): ReactElement {
  const x = widgetMood(c);
  const step = Math.floor((size.width - 20) / 5);
  const roomy = size.height >= 92;
  const face = clamp(Math.min(step - 12, size.height - (roomy ? 56 : 24)), 28, 52);
  return (
    <FlexWidget style={{ width: 'match_parent', height: 'match_parent', flexDirection: 'column', backgroundColor: t.card, borderRadius: 22, paddingHorizontal: 10, justifyContent: 'center', alignItems: 'center' }}>
      {roomy && <FlexWidget {...opens('duygu')} style={{ width: 'match_parent', paddingHorizontal: 8, paddingBottom: 4 }}><Title t={t} text={x.title} /></FlexWidget>}
      <FlexWidget style={{ flexDirection: 'row' }}>
        {MOOD.map(([m, name]) => (
          <FlexWidget key={m} clickAction="DUYGU" clickActionData={{ m }} accessibilityLabel={x.m === m ? `${name}, seçili` : name} style={{ width: step, height: Math.max(48, face + 10), justifyContent: 'center', alignItems: 'center' }}>
            <FlexWidget style={{ width: face + 10, height: face + 10, borderRadius: Math.round(face / 2) + 5, justifyContent: 'center', alignItems: 'center', ...(x.m === m ? { borderWidth: 2, borderColor: t.ink } : {}) }}>
              <SvgWidget svg={faceXml(m, t, face * SHARP)} style={{ width: face, height: face }} />
            </FlexWidget>
          </FlexWidget>
        ))}
      </FlexWidget>
    </FlexWidget>
  );
}
