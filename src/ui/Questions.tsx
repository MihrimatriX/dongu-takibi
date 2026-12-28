import { View } from 'react-native';
import * as A from '../core/actions';
import { ASK, MOOD } from '../core/lists';
import { asksMovement, warningsFor } from '../core/pregnancy';
import type { Ask, DayLog, Day, Mood, Plan } from '../core/types';
import * as touch from '../platform/touch';
import { edit, openSheet, useStore, type Sheet } from '../store';
import { Face, LinkButton, Notice, Options, Tap, TIGHT, Txt } from './base';
import { useTheme } from './theme';

/** O gün sorulacaklar; gizlenenler hariç. Kanama her zaman sorulur, tahmin ona dayanır. */
export const asksFor = (plan: Plan, n: Day): Ask[] =>
  (['f', 'm', 'p', 'e', ...(asksMovement(plan, n) ? ['h' as const] : []), 'a', 'c'] as Ask[]).filter((k) => k === 'f' || !plan.ayar.kapali.includes(k));
/** Bugün ekranında kısa tutulur; bunlar günün penceresinde sorulur. */
const DEEP: Ask[] = ['a', 'c'];

function pick<K extends Ask>(n: Day, k: K, v: NonNullable<DayLog[K]>) {
  touch.tap();
  edit((d) => A.setAsk(d, n, k, v));
}
export function MoodRow({ n }: { n: Day }) {
  const t = useTheme();
  const m = useStore((s) => s.data.log[n]?.m);
  return (
    <View style={{ flexDirection: 'row', gap: 4 }}>
      {MOOD.map(([v, title]) => (
        <Tap
          key={v} id={`yuz-${v}`} label={`Ruh hali: ${title}`} role="checkbox" state={{ checked: m === v }} onPress={() => pick(n, 'm', v as Mood)}
          style={{ flex: 1, alignItems: 'center', gap: 4, paddingVertical: 8, borderRadius: 16, backgroundColor: t.fill, borderWidth: 2, borderColor: m === v ? t.acc : t.fill }}
        >
          <Face m={v} size={34} />
          <Txt size={12} line={16} center w={m === v ? 600 : 400} maxFontSizeMultiplier={TIGHT}>{title}</Txt>
        </Tap>
      ))}
    </View>
  );
}
/** İşaretlenen duygular ve etkenler, bir iki satır. */
export const moodLine = (g: DayLog | undefined) => [g?.d?.join(', '), g?.k?.length ? `Etkileyen: ${g.k.join(', ')}` : ''].filter(Boolean).join('\n');

/** `back`: duygu penceresi buradan açılırsa geri dönülecek yer. */
export function Questions({ n, back, brief }: { n: Day; back?: Sheet; brief?: boolean }) {
  const plan = useStore((s) => s.data.plan);
  const g = useStore((s) => s.data.log[n]) ?? {};
  const feelings = moodLine(g);
  return (
    <>
      {asksFor(plan, n).filter((k) => !brief || !DEEP.includes(k)).map((k) => (
        <View key={k} style={{ gap: 8 }}>
          <Txt w={600} accessibilityRole="header">{ASK[k].title}</Txt>
          {k === 'm' ? (
            <>
              <MoodRow n={n} />
              {!!feelings && <Txt mut size={15}>{feelings}</Txt>}
              <LinkButton title={feelings ? 'Duyguları düzenle' : 'Ne hissettiğini ekle'} onPress={() => openSheet({ kind: 'mood', n, back })} id="duygu-ac" />
            </>
          ) : (
            <Options id={`soru-${k}`} label={ASK[k].title} fit={k === 'f' || k === 'p' || k === 'e'} options={ASK[k].options as readonly (readonly [string | number, string])[]} on={(v) => g[k] === v} onPress={(v) => pick(n, k, v as never)} />
          )}
          {k === 'a' && g.a === 'farkli' && <Notice>Rengi, kokusu ya da kıvamı değişen akıntı için bir sağlık uzmanına danışmak iyi olur.</Notice>}
          {warningsFor(plan, n, g, k).map((x) => <Notice key={x}>{x}</Notice>)}
        </View>
      ))}
    </>
  );
}
