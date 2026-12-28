import { ScrollView, View } from 'react-native';
import { tipsFor, type Tip } from '../core/guide';
import { openSheet, useStore } from '../store';
import { Head, Icon, Tap, Txt } from './base';
import { useTheme } from './theme';

function TipCard({ x, first }: { x: Tip; first: boolean }) {
  const t = useTheme();
  const ink = first ? t.on : t.ink;
  return (
    <Tap onPress={() => openSheet({ kind: 'article', id: x.article })} label={`${x.title}. ${x.text}`} hint="Yazıyı açar" id={`oneri-${x.article}`} style={{ width: 226, justifyContent: 'flex-start', borderRadius: 24, backgroundColor: first ? t.acc : t.soft, padding: 16, gap: 10 }}>
      <View style={{ width: 40, height: 40, borderRadius: 14, backgroundColor: first ? t.on : t.card, alignItems: 'center', justifyContent: 'center' }}><Icon name={x.icon} size={22} color={t.acc} /></View>
      <Txt w={600} size={18} line={23} c={ink}>{x.title}</Txt>
      <Txt size={15} line={21} c={ink} style={{ flexGrow: 1 }}>{x.text}</Txt>
      <Txt size={15} w={600} c={first ? t.on : t.acc}>Devamını oku</Txt>
    </Tap>
  );
}
/** Günün önerileri; bulunulan evreye göre değişir, yana kayar. */
export function TipRow({ title = 'Bugün için' }: { title?: string }) {
  const calc = useStore((s) => s.calc);
  const { T, cycle: c, data } = calc;
  const where = data.plan.geb ? 'geb' : c.next && T > c.next.to ? 'gec' : c.bleeding ? 'regl' : (calc.phase()?.id ?? null);
  const list = tipsFor(T, where, 5);
  return (
    <View style={{ gap: 12 }}>
      <Head style={{ paddingLeft: 4 }}>{title}</Head>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -16 }} contentContainerStyle={{ gap: 12, paddingHorizontal: 16 }} decelerationRate="fast" snapToInterval={238}>
        {list.map((x, i) => <TipCard key={x.article} x={x} first={!i} />)}
      </ScrollView>
    </View>
  );
}
